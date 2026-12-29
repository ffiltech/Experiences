<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
umask(0077);
$root=dirname(__DIR__);
chdir($root);
$cfg=getenv('EXPERIENCES_CONFIG')?:$root.'/.private/config.php';
if(!is_file($cfg)){fwrite(STDERR,"Copy config.example.php to .private/config.php and fill in the settings first.\n");exit(1);}
putenv('EXPERIENCES_CONFIG='.realpath($cfg));
require $root.'/dist/server/bootstrap.php';
function check(bool $valid,string $what):void{
    if(!$valid){fwrite(STDERR,"Check $what.\n");exit(1);}
}
$nickname=trim($config['nickname']??'New');
check((bool)preg_match('/^[\pL\pM\pN ._-]{0,24}$/uD',$nickname),'nickname');
$brand=trim($nickname.' Experiences');
$url=rtrim($config['app_url'],'/');
$parts=parse_url($url);
check((bool)filter_var($url,FILTER_VALIDATE_URL) && !isset($parts['query']) && !isset($parts['fragment']) && !isset($parts['user'])
    && ($parts['scheme']==='https'||($parts['scheme']==='http' && $parts['host']==='localhost')),'app_url');
$contact=$config['contact_email']??'';
check((bool)filter_var($contact,FILTER_VALIDATE_EMAIL) && (bool)preg_match('/^[a-zA-Z0-9._+@-]+$/D',$contact),'contact_email');
$admin=strtolower(trim($config['admin_email']??''));
check((bool)filter_var($admin,FILTER_VALIDATE_EMAIL),'admin_email');
check(!empty($config['database_url']),'database_url');
if(!is_dir('.private'))check(mkdir('.private',0700),'private directory');
check(!is_link('.private') && chmod('.private',0700),'private permissions');
foreach(['server','public'] as $dir){
    check(!is_link($dir),$dir);
    $files=new RecursiveIteratorIterator(new RecursiveDirectoryIterator("dist/$dir",FilesystemIterator::SKIP_DOTS));
    foreach($files as $file){
        $dest=substr($file->getPathname(),5);
        $parent=dirname($dest);
        if(!is_dir($parent))check(mkdir($parent,0700,true),$parent);
        check(!is_link($parent)&&!is_link($dest),$dest);
        $text=file_get_contents($file->getPathname());
        if(in_array($file->getExtension(),['php','html','js'],true)){
            $text=strtr($text,[
                'New Experiences'=>$brand,'New <span>Experiences'=>$nickname.' <span>Experiences',
                'PUBLIC_CONTACT'=>$contact,
                'window.cartoEnabled=false'=>'window.cartoEnabled='.(!empty($config['carto_api_key'])?'true':'false')
            ]);
        }
        check(file_put_contents($dest,$text)!==false,$dest);
    }
}
try {
    db()->beginTransaction();
    db()->exec(file_get_contents('database/schema.sql'));
    query("SELECT pg_advisory_xact_lock(3441440)");
    if(!query("SELECT id FROM fil_v2.users WHERE role='admin' LIMIT 1")->fetch()){
        check(!query('SELECT id FROM fil_v2.users WHERE email=?',[$admin])->fetch(),'admin_email already registered as a member');
        $token=bin2hex(random_bytes(32));
        query("UPDATE fil_v2.invitations SET revoked_at=now() WHERE role='admin' AND accepted_at IS NULL AND revoked_at IS NULL");
        query("INSERT INTO fil_v2.invitations(email,token_hash,role) VALUES (?,?,'admin')",[$admin,hash('sha256',$token)]);
        $activation='.private/admin-activation.txt';
        check(!is_link($activation)&&file_put_contents($activation,$url.'/#invite/'.$token.PHP_EOL)!==false && chmod($activation,0600),'activation file');
        $message="Private activation link saved to .private/admin-activation.txt for seven days.";
    }else{
        $message="Existing administrator preserved.";
        if(is_file('.private/admin-activation.txt'))unlink('.private/admin-activation.txt');
    }
    db()->commit();
    echo "Setup completed. $message\n";
} catch(Throwable $e){
    fwrite(STDERR,"Database setup failed. Check configuration, TLS, permissions and PostgreSQL availability.\n");
    exit(1);
}
