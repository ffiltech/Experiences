<?php
if (PHP_SAPI !== 'cli') exit;
require __DIR__.'/../server/bootstrap.php';
$c=['invite'=>hash('sha256','test'),'email'=>'test@example.invalid','sent'=>1000,'tries'=>0];
foreach ([[$c,'test',$c['email'],1599,true],[$c,'test',$c['email'],1600,false],
    [$c,'other',$c['email'],1000,false],[$c,'test','other@example.invalid',1000,false],
    [['tries'=>5]+$c,'test',$c['email'],1000,false],[[],'test',$c['email'],1000,false]] as [$saved,$token,$email,$time,$expected]) {
    if (verificationIsCurrent($saved,$token,$email,$time)!==$expected) exit(1);
}
echo "Verification checks passed.";
