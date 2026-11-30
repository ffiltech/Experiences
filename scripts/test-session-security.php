<?php
if (PHP_SAPI !== 'cli') exit;
require __DIR__.'/../server/bootstrap.php';
db()->beginTransaction();
try {
    $id=query('INSERT INTO fil_v2.users(email,name,password_hash) VALUES (?,?,?) RETURNING id',[bin2hex(random_bytes(16)).'@example.invalid','Session test','disabled'])->fetchColumn();
    $session=['uid'=>$id,'version'=>1,'started'=>time(),'last_seen'=>time()];
    $check=function(array $saved,bool $expected) {
        $_SESSION=$saved;
        if ((currentUser()!==null)!==$expected) throw new Exception('Unexpected session validity');
    };
    $check($session,true);
    $check(['last_seen'=>time()-1801]+$session,false);
    $check(['started'=>time()-43201]+$session,false);
    $check(['uid'=>$id],false);
    query('UPDATE fil_v2.users SET session_version=session_version+1 WHERE id=?',[$id]);
    $check($session,false);
    $session['version']=2;
    $check($session,true);
    query('UPDATE fil_v2.users SET active=false,session_version=session_version+1 WHERE id=?',[$id]);
    $check($session,false);
    query('UPDATE fil_v2.users SET active=true WHERE id=?',[$id]);
    $check($session,false);
    echo "PASS: expiry, credential rotation and suspension.\n";
} finally { db()->rollBack(); }
