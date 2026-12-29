<?php
declare(strict_types=1);

function recoveryMessage(array $config,string $email,string $value,bool $password): bool {
    $en=$config['lang']==='en';
    if ($password) {
        $title=$en?'Your temporary password':'La tua password temporanea';
        $copy=$en?'Sign in within 30 minutes to activate this password. You can then change it in Profile.':'Accedi entro 30 minuti per attivare questa password. Potrai poi cambiarla dal Profilo.';
    } else {
        $title=$en?'Password recovery code':'Codice per il recupero password';
        $copy=$en?'Enter this code in the same browser within 10 minutes. Never share it.':'Inserisci questo codice nello stesso browser entro 10 minuti. Non condividerlo.';
    }
    $url=rtrim($config['app_url'],'/').($en?'/en.html':'/').'#login';
    $link=htmlspecialchars($url,ENT_QUOTES,'UTF-8');
    $cta=$en?'Sign in':'Accedi';
    $body="<p>$copy</p><p style='background:#eef3ed;padding:16px;text-align:center;font:bold 18px monospace;word-break:break-all'><span>$value</span></p>";
    if ($password) $body.="<p><a style='color:#103f36' href='$link'>$cta</a></p>";
    try {
        $mail=invitationMailer($config);
        $mail->addAddress($email);
        $mail->Subject=$title;
        $mail->isHTML(true);
        $layout=englishMailLayout($title,$body);
        $mail->Body=$en?$layout:str_replace(['lang="en"','If you did not expect this message, you can safely ignore it.'],['lang="it"','Se non hai richiesto il recupero, ignora questa email.'],$layout);
        $mail->AltBody=$copy."\n\n".$value.($password?"\n\n".$url:'');
        return $mail->send();
    } catch(Throwable $e) {return false;}
}

function requestRecovery(array $config,array $data): never {
    $start=microtime(true);
    $email=emailValue($data);
    rateLimit('recovery-ip',12);
    rateLimit('recovery-email',4,$email);
    if(time()-($_SESSION['reset']['time']??0)<60)fail('Attendi un minuto prima di richiedere un altro codice.',429);
    $id=bin2hex(random_bytes(24));
    $key=bin2hex(random_bytes(32));
    $_SESSION['reset']=['id'=>$id,'key'=>$key,'time'=>time()];
    $code=str_pad((string)random_int(0,999999),6,'0',STR_PAD_LEFT);
    $digest=hash_hmac('sha256',$code,$key);
    query("DELETE FROM fil_v2.password_recovery WHERE created_at<now()-interval '7 days'");
    query("UPDATE fil_v2.password_recovery SET pending_hash=NULL,status='expired' WHERE pending_hash IS NOT NULL AND expires_at<=now()");
    $uid=query("INSERT INTO fil_v2.password_recovery(id,user_id,account_version,code_digest)
        SELECT ?,id,session_version,? FROM fil_v2.users WHERE email=? AND active RETURNING user_id",[$id,$digest,$email])->fetchColumn();
    if($uid){
        $ok=recoveryMessage($config,$email,$code,false);
        query('UPDATE fil_v2.password_recovery SET status=? WHERE id=?',[$ok?'sent':'mail_failed',$id]);
    }
    // Same response and a minimum response time for all addresses.
    $wait=random_int(1800000,2200000)-(int)((microtime(true)-$start)*1000000);
    if($wait>0)usleep($wait);
    respond(['ok'=>true]);
}

function verifyRecovery(array $config,array $data): never {
    rateLimit('recovery-verify',30);
    $code=inputText($data,'code',6);
    $reset=$_SESSION['reset']??[];
    $invalid='Codice non valido o scaduto. Richiedine uno nuovo se necessario.';
    if(!$reset||!preg_match('/^[0-9]{6}$/D',$code))fail($invalid);
    $id=$reset['id'];
    $digest=hash_hmac('sha256',$code,$reset['key']);
    // One atomic claim. Failed attempts persist even if the request exits.
    $row=query("UPDATE fil_v2.password_recovery r SET attempts=attempts+1,
        status=CASE WHEN code_digest=? THEN 'verified' WHEN attempts>=4 THEN 'locked' ELSE 'sent' END
        FROM fil_v2.users u WHERE r.id=? AND r.user_id=u.id AND u.active AND r.account_version=u.session_version
        AND status='sent' AND attempts<5 AND expires_at>now() RETURNING r.status,u.email",[$digest,$id])->fetch();
    if(!$row||$row['status']!=='verified')fail($invalid);
    unset($_SESSION['reset']);
    $password=strtr(base64_encode(random_bytes(15)),'+/','-_');
    $hash=password_hash($password,PASSWORD_DEFAULT);
    $ok=recoveryMessage($config,$row['email'],$password,true);
    query("UPDATE fil_v2.password_recovery SET status=?,verified_at=now(),pending_hash=?,expires_at=now()+interval '30 minutes' WHERE id=?",
        [$ok?'pending':'password_mail_failed',$ok?$hash:null,$id]);
    if(!$ok)fail('Invio non riuscito. Riprova più tardi.',503);
    respond(['ok'=>true]);
}

function activateRecovery(array $user,string $password): int {
    if(strlen($password)!==20)return 0;
    $params=[$user['id'],$user['session_version']];
    $row=query("SELECT id,pending_hash FROM fil_v2.password_recovery WHERE user_id=? AND account_version=?
        AND status='pending' AND expires_at>now() ORDER BY verified_at DESC LIMIT 1",$params)->fetch();
    if(!$row||!password_verify($password,$row['pending_hash']))return 0;
    db()->beginTransaction();
    $version=query("UPDATE fil_v2.users SET password_hash=?,session_version=session_version+1
        WHERE id=? AND session_version=? AND active AND password_hash=? AND EXISTS
        (SELECT 1 FROM fil_v2.password_recovery WHERE id=? AND status='pending' AND expires_at>now())
        RETURNING session_version",[$row['pending_hash'],...$params,$user['password_hash'],$row['id']])->fetchColumn();
    if(!$version){db()->rollBack();return 0;}
    query("UPDATE fil_v2.password_recovery SET pending_hash=NULL,status=CASE WHEN id=? THEN 'activated' ELSE 'superseded' END,
        redeemed_at=CASE WHEN id=? THEN now() END WHERE user_id=? AND account_version=? AND status IN ('pending','sent')",
        [$row['id'],$row['id'],...$params]);
    audit((int)$user['id'],'password_recovered');
    db()->commit();
    return (int)$version;
}
