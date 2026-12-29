<?php
declare(strict_types=1);
require_once __DIR__.'/PHPMailer.php';
require_once __DIR__.'/SMTP.php';
require_once __DIR__.'/Exception.php';

function invitationMailer(array $config): \PHPMailer\PHPMailer\PHPMailer {
    $settings=$config['smtp']??[];
    foreach(['host','port','username','password','from_email'] as $key)if(empty($settings[$key]))throw new RuntimeException('SMTP configuration missing');
    $mail=new \PHPMailer\PHPMailer\PHPMailer(true);
    $mail->isSMTP();$mail->Host=$settings['host'];$mail->Port=(int)$settings['port'];
    $mail->SMTPAuth=true;$mail->Username=$settings['username'];$mail->Password=$settings['password'];
    $mail->SMTPSecure=$mail->Port===465?'ssl':'tls';
    $mail->SMTPOptions=['ssl'=>['verify_peer'=>true,'verify_peer_name'=>true,'allow_self_signed'=>false]];
    $mail->Timeout=12;$mail->getSMTPInstance()->Timelimit=20;$mail->SMTPDebug=0;$mail->CharSet='UTF-8';
    $mail->setFrom($settings['from_email'],$settings['from_name']??'New Experiences');
    $mail->addReplyTo('PUBLIC_CONTACT','New Experiences');
    return $mail;
}
function englishMailLayout(string $title, string $body): string {
    return <<<HTML
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#f8f7f2;color:#152e29;font:16px/1.6 Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" style="max-width:540px;background:white;border-radius:20px">
<tr><td style="padding:24px;background:#103f36;color:#ffdfb6;font-size:23px;border-radius:20px 20px 0 0"><strong>New Experiences</strong></td></tr>
<tr><td style="padding:26px"><h1 style="font-size:26px;line-height:1.2">$title</h1>$body</td></tr>
<tr><td style="padding:20px 26px;color:#52635e;font-size:14px">If you did not expect this message, you can safely ignore it.</td></tr>
</table></td></tr></table></body></html>
HTML;
}
function prepareInvitationMail(array $config,string $email,string $inviter,string $url): \PHPMailer\PHPMailer\PHPMailer {
    $mail=invitationMailer($config);$mail->addAddress($email);
    $safe=fn(string $s):string=>htmlspecialchars($s,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');
    $name=$safe($inviter);$link=$safe($url);
    if (($config['lang']??'it')==='en') {
        $mail->isHTML(true);
        $mail->Subject='Your invitation to New Experiences';
        $mail->Body=englishMailLayout('Your next trip starts here',<<<HTML
<p><strong>$name</strong> has invited you to New Experiences, a private space to plan trips and share memories.</p>
<p><a href="$link" style="display:inline-block;background:#103f36;color:white;padding:13px 22px;border-radius:12px;text-decoration:none">Accept invitation →</a></p>
<p>Use this email address to sign up. This invitation works once and expires in 7 days.</p>
<p>If the button does not work, copy the following link into your browser.</p><a style="word-break:break-all" href="$link">$link</a>
HTML);
        $mail->AltBody="$inviter invited you to New Experiences.\n\n$url\n\nUse this email to sign up. The link works once and expires in 7 days.";
        return $mail;
    }
    $mail->Subject='Il tuo invito a New Experiences';$mail->isHTML(true);
    $mail->Body='<!doctype html><html lang="it"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#f6f5ee;color:#133e36;font-family:Arial,sans-serif"><table role="presentation" width="100%"><tr><td align="center" style="padding:32px 16px"><table role="presentation" width="100%" style="max-width:560px;background:white;border-radius:20px"><tr><td style="padding:32px;background:#103f36;color:white;border-radius:20px 20px 0 0"><strong style="font-size:28px">New Experiences</strong><p>Il mondo, a modo tuo.</p></td></tr><tr><td style="padding:32px"><p style="color:#103f36;font-weight:bold">UN POSTO RISERVATO A TE</p><h1 style="font-size:28px">Il prossimo viaggio comincia qui.</h1><p style="font-size:16px;line-height:1.7"><strong>'.$name.'</strong> ti invita a New Experiences: uno spazio privato per organizzare viaggi, raccogliere luoghi e condividere ricordi.</p><p style="padding:18px 0"><a href="'.$link.'" style="display:inline-block;background:#103f36;color:white;padding:16px 24px;border-radius:12px;text-decoration:none;font-weight:bold">Accetta il tuo invito →</a></p><p style="line-height:1.7">Il link è personale, utilizzabile una sola volta e valido per 7 giorni. Registrati usando l’indirizzo email a cui hai ricevuto questo invito.</p><p style="font-size:13px;line-height:1.6">Se il pulsante non funziona, copia questo indirizzo nel browser:<br><a href="'.$link.'" style="color:#103f36;word-break:break-all">'.$link.'</a></p><p style="font-size:13px;color:#60777a">Non ti aspettavi questo invito? Puoi ignorare questa email. Per informazioni: <a href="mailto:PUBLIC_CONTACT">PUBLIC_CONTACT</a>.</p></td></tr></table></td></tr></table></body></html>';
    $mail->AltBody="$inviter ti invita a New Experiences.\n\nAccetta il tuo invito: $url\n\nIl link è personale, monouso e valido per 7 giorni. Usa questa email per registrarti.\nSe non aspettavi l'invito puoi ignorarlo.\nInformazioni: PUBLIC_CONTACT";
    return $mail;
}
function sendInvitationMail(array $config,string $email,string $inviter,string $url): string {
    if($email==='')return 'not_requested';
    try{$mail=prepareInvitationMail($config,$email,$inviter,$url);return $mail->send()?'sent':'failed';}
    catch(Throwable $e){error_log('New Experiences: invitation SMTP delivery failed ('.get_class($e).').');return 'failed';}
}

function verificationMailer(array $config, string $email, string $code, bool $preview=false): \PHPMailer\PHPMailer\PHPMailer {
    if (!preg_match('/^[0-9]{6}$/D',$code)) throw new InvalidArgumentException('Invalid verification code');
    $mail=invitationMailer($config);
    $mail->addAddress($email);
    if (($config['lang']??'it')==='en') {
        $mail->isHTML(true);
        $mail->Subject=($preview?'[Preview] ':'').'Verify your email address';
        $validity=$preview?'Sample code for preview only.':'The code expires in 10 minutes.';
        $mail->Body=englishMailLayout('Verify your email',"<p>Enter this code on the registration page.</p><div style='text-align:center;background:#eef3ed;padding:18px;font:bold 32px monospace;letter-spacing:4px'><span>$code</span></div><p>$validity</p>");
        $mail->AltBody="Enter this code on the registration page.\n\n$code\n\n$validity";
        return $mail;
    }
    $brand=htmlspecialchars('New Experiences',ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');
    $mail->Subject=($preview?'[Anteprima] ':'').'Verifica il tuo indirizzo email';
    $mail->isHTML(true);
    $validity=$preview?'Anteprima grafica. Questo codice è dimostrativo.':'Il codice scade tra 10 minuti.';
    $mail->Body=<<<HTML
<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#f6f5ee;color:#133e36;font-family:Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:500px;background:#ffffff;border:1px solid #d6deea;border-radius:20px;overflow:hidden">
<tr><td style="padding:20px 26px;background:#103f36;color:#e3fa98;font-size:21px;font-weight:bold">$brand</td></tr>
<tr><td style="padding:24px 26px"><h1 style="margin:0 0 12px;font-size:26px;line-height:1.2">Conferma la tua email</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:1.55">Copia il codice e inseriscilo nella pagina di registrazione.</p>
<div style="padding:18px 6px;text-align:center;background:#eef3ed;border:1px solid #dce4df;border-radius:12px">
<span dir="ltr" style="display:inline-block;font: bold 34px/1.3 Consolas,monospace;letter-spacing:3px;color:#103f36;user-select:all;-webkit-user-select:all">$code</span></div>
<p style="margin:14px 0 0;font-size:14px;color:#535d72">$validity</p></td></tr>
<tr><td style="padding:16px 26px;border-top:1px solid #dce2eb;color:#535d72;font-size:13px;line-height:1.5">Se non hai richiesto la registrazione, puoi ignorare questa email.</td></tr>
</table></td></tr></table></body></html>
HTML;
    $mail->AltBody="Conferma la tua email. Inserisci questo codice nella pagina di registrazione:\n\n$code\n\n$validity\nSe non hai richiesto la registrazione, puoi ignorare questa email.";
    return $mail;
}
