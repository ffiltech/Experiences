<?php
// CLI only. The web application never runs schema migrations.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__.'/../server/bootstrap.php';
db()->exec(file_get_contents(__DIR__.'/../server/schema.sql'));
if (!query("SELECT id FROM fil_v2.users WHERE role='admin' LIMIT 1")->fetch()) {
    $token=bin2hex(random_bytes(32));
    query("UPDATE fil_v2.invitations SET revoked_at=now() WHERE role='admin' AND accepted_at IS NULL");
    query("INSERT INTO fil_v2.invitations(email,token_hash,role) VALUES (?,?,'admin')",[$config['admin_email'],hash('sha256',$token)]);
    $dir=__DIR__.'/../.private'; if (!is_dir($dir)) mkdir($dir,0700,true);
    file_put_contents($dir.'/admin-activation.txt',rtrim($config['app_url'],'/').'/#invite/'.$token);
    echo "Schema initialized. Admin activation saved in .private/admin-activation.txt (valid 7 days).\n";
} else echo "Schema verified. Existing administrator preserved.\n";
