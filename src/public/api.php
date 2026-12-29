<?php
declare(strict_types=1);
$bootstrap=dirname(__DIR__).'/server/bootstrap.php';
require dirname($bootstrap).'/places.php';
require $bootstrap;
$config['lang']=($_GET['lang']??'')==='en'?'en':'it';
require dirname($bootstrap).'/covers.php';
require dirname($bootstrap).'/mailer.php';
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
ini_set('session.use_only_cookies','1');
session_name('newexp_sid');
ini_set('session.use_strict_mode','1');
session_set_cookie_params(['lifetime'=>0,'path'=>rtrim(str_replace('\\','/',dirname($_SERVER['SCRIPT_NAME'])),'/') . '/', 'secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
session_start();
$_SESSION['csrf'] ??= bin2hex(random_bytes(32));
try {
    $action = $_GET['action'] ?? 'session';
    $method = $_SERVER['REQUEST_METHOD'];
    if (!in_array($method,['GET','POST'],true)) fail('Metodo non consentito.',405);
    if ($method === 'POST') {
        if(!str_starts_with(strtolower($_SERVER['CONTENT_TYPE']??''),'application/json'))fail('Formato non valido.',415);
        if (!hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '')) fail('Sessione scaduta. Ricarica la pagina.',403);
        if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 65536) fail('Richiesta troppo grande.',413);
        $data = json_decode(file_get_contents('php://input',false,null,0,65537),true,32,JSON_THROW_ON_ERROR);
        if (!is_array($data)) fail('Richiesta non valida.');
    } else { $data = []; }
    $readActions = ['session','trips','trip','invitations','admin','cover'];
    if (!in_array($action,$readActions,true) && $method !== 'POST') fail('Metodo non consentito.',405);
    if ($action === 'session') respond(['user'=>currentUser(),'csrf'=>$_SESSION['csrf']]);
    require_once dirname($bootstrap).'/recovery.php';
    if ($action === 'recover') requestRecovery($config,$data);
    if ($action === 'verify-reset') verifyRecovery($config,$data);
    if ($action === 'login') {
        rateLimit('login',20);
        $email = emailValue($data); $password = inputText($data,'password',200);
        $u = query('SELECT * FROM fil_v2.users WHERE email=? AND active=true',[$email])->fetch();
        $hash = $u['password_hash'] ?? '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.';
        $activated=false;
        if (!password_verify($password,$hash) || !$u) {
            $version=$u?activateRecovery($u,$password):0;
            if(!$version) fail('Email o password non corrette.',401);
            $u['session_version']=$version;
            $activated=true;
        }
        bindAccountSession((int)$u['id'],(int)$u['session_version']);
        respond(['activated'=>$activated,'user'=>currentUser(),'csrf'=>$_SESSION['csrf']]);
    }
    if ($action === 'logout') { $_SESSION=[]; session_regenerate_id(true); $_SESSION['csrf']=bin2hex(random_bytes(32)); respond(['csrf'=>$_SESSION['csrf']]); }
    if ($action === 'invite-info') {
        rateLimit('invite-info',60);
        $i=query('SELECT email, expires_at FROM fil_v2.invitations WHERE token_hash=? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>now() AND (invited_by IS NULL OR EXISTS (SELECT 1 FROM fil_v2.users sender WHERE sender.id=invited_by AND sender.active))',[hash('sha256',$data['token'] ?? '')])->fetch();
        if (!$i) fail('Questo invito è scaduto o non è più disponibile.',404);
        respond($i);
    }
    if ($action === 'verification-code') {
        rateLimit('verification-ip',10);
        $email=emailValue($data);
        $tokenHash=hash('sha256',inputText($data,'token',100));
        $invite=query("SELECT id FROM fil_v2.invitations WHERE token_hash=? AND coalesce(email,'')='' AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>now() AND EXISTS (SELECT 1 FROM fil_v2.users sender WHERE sender.id=invited_by AND sender.active)",[$tokenHash])->fetchColumn();
        if (!$invite) fail('Invito non disponibile.',404);
        if (time()-($_SESSION['verification']['sent'] ?? 0)<60) fail('Attendi un minuto prima di richiedere un altro codice.',429);
        rateLimit('verification-invite',5,(string)$invite);
        rateLimit('verification-email',5,$email);
        $code=str_pad((string)random_int(0,999999),6,'0',STR_PAD_LEFT);
        try {
            $mail=verificationMailer($config,$email,$code);
            if (!$mail->send()) throw new RuntimeException();
        } catch (Throwable $e) { fail('Invio non riuscito. Riprova più tardi.',503); }
        $_SESSION['verification']=['invite'=>$tokenHash,'email'=>$email,'digest'=>hash('sha256',$code),'sent'=>time(),'tries'=>0];
        respond(['ok'=>true]);
    }
    if ($action === 'register') {
        rateLimit('register',15);
        $name=inputText($data,'name',80); $password=inputText($data,'password',200);
        if (strlen($password)>72) fail('Usa al massimo 72 byte per la password.');
        if (strlen($password)<12) fail('Scegli una password di almeno 12 caratteri.');
        $token=inputText($data,'token',100);
        db()->beginTransaction();
        $i=query('SELECT * FROM fil_v2.invitations WHERE token_hash=? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>now() AND (invited_by IS NULL OR EXISTS (SELECT 1 FROM fil_v2.users sender WHERE sender.id=invited_by AND sender.active)) FOR UPDATE',[hash('sha256',$token)])->fetch();
        if (!$i) { db()->rollBack(); fail('Invito scaduto o già utilizzato.'); }
        $email=$i['email']?:emailValue($data);
        if (!$i['email']) {
            $challenge=$_SESSION['verification'] ?? [];
            if (!verificationIsCurrent($challenge,$token,$email,time())) {
                fail('Richiedi un nuovo codice per questa email.');
            }
            $_SESSION['verification']['tries']++;
            $code=inputText($data,'code',6);
            if (!preg_match('/^[0-9]{6}$/D',$code) || !hash_equals($challenge['digest'],hash('sha256',$code))) fail('Codice di verifica non corretto.');
        }
        if (query('SELECT id FROM fil_v2.users WHERE email=?',[$email])->fetch()) { db()->rollBack(); fail('Account già presente: accedi con la tua password.'); }
        $id=query('INSERT INTO fil_v2.users(email,name,password_hash,role) VALUES (?,?,?,?) RETURNING id',[$email,$name,password_hash($password,PASSWORD_DEFAULT),$i['role']])->fetchColumn();
        query('UPDATE fil_v2.invitations SET accepted_at=now(),email=? WHERE id=?',[$email,$i['id']]); audit((int)$id,'Account attivato su invito'); db()->commit();
        bindAccountSession((int)$id,1); respond(['user'=>currentUser(),'csrf'=>$_SESSION['csrf']]);
    }
    $u=requireUser(); $uid=(int)$u['id'];
    if ($action === 'dismiss-invite-tip') {
        query('UPDATE fil_v2.users SET invite_tip_dismissed=true WHERE id=?',[$uid]);
        respond(['ok'=>true]);
    }
    if ($action === 'cover') {
        $key=$_GET['key']??'';
        if(!validCoverKey($key))fail('Copertina non disponibile.',404);
        $image=query('SELECT c.image_data FROM fil_v2.cover_images c WHERE c.key=? AND EXISTS (SELECT 1 FROM fil_v2.trips t WHERE t.cover=c.key AND (t.user_id=? OR EXISTS (SELECT 1 FROM fil_v2.trip_members m WHERE m.trip_id=t.id AND m.user_id=?)))',[$key,$uid,$uid])->fetchColumn();
        if(!$image)fail('Copertina non disponibile.',404);
        header('Content-Type: image/jpeg');header('Cache-Control: private, no-store');echo base64_decode($image);exit;
    }
    if ($action==='places') suggestPlaces($data,$config,$uid);
    if ($action === 'companions') {
        $tid=(int)($data['trip_id']??0);tripAccess($tid,$uid,true);
        $people=json_decode($data['people']??'[]',true,32,JSON_THROW_ON_ERROR);
        if(!is_array($people)||count($people)>50)fail('Massimo 50 persone.');
        $clean=[];foreach($people as $p){if(!is_array($p))fail('Persona non valida.');$name=inputText($p,'name',80);$surname=inputText($p,'surname',80,false);$gender=inputText($p,'gender',40,false);if(!in_array($gender,['','Donna','Uomo','Non binario','Altro','Non specificato'],true))fail('Genere non valido.');$type=inputText($p,'type',10,false)?:'person';if(!in_array($type,['person','group'],true))fail('Tipo compagno non valido.');$clean[]=['type'=>$type,'name'=>$name,'surname'=>$type==='group'?'':$surname,'gender'=>$type==='group'?'':$gender];}
        query('UPDATE fil_v2.trips SET companions=?::jsonb WHERE id=?',[json_encode($clean),$tid]);respond(['ok'=>true]);
    }
    if ($action === 'trips') respond(query("SELECT t.id,t.user_id,t.title,t.destination,t.country,t.start_date,t.end_date,t.cover,t.created_at,(SELECT image_data FROM fil_v2.cover_images c WHERE c.key=concat('url3:',t.id) AND c.user_id=t.user_id) cover_url, (SELECT created_at FROM fil_v2.trip_favorites f WHERE f.trip_id=t.id AND f.user_id=?) AS pinned_at, (SELECT count(*) FROM fil_v2.entries e WHERE e.trip_id=t.id) AS entry_count FROM fil_v2.trips t WHERE t.user_id=? OR EXISTS (SELECT 1 FROM fil_v2.trip_members m WHERE m.trip_id=t.id AND m.user_id=?) ORDER BY t.start_date DESC NULLS FIRST",[$uid,$uid,$uid])->fetchAll());
    if ($action === 'favorite') {
        $tid=(int)($data['id']??0);tripAccess($tid,$uid);
        if(!isset($data['pinned'])||!is_bool($data['pinned']))fail('Preferenza non valida.');
        db()->beginTransaction();query('SELECT id FROM fil_v2.users WHERE id=? FOR UPDATE',[$uid]);
        if($data['pinned']){
            $existing=query('SELECT 1 FROM fil_v2.trip_favorites WHERE user_id=? AND trip_id=?',[$uid,$tid])->fetchColumn();
            $count=(int)query('SELECT count(*) FROM fil_v2.trip_favorites f JOIN fil_v2.trips t ON t.id=f.trip_id WHERE f.user_id=? AND (t.user_id=? OR EXISTS (SELECT 1 FROM fil_v2.trip_members m WHERE m.trip_id=t.id AND m.user_id=?))',[$uid,$uid,$uid])->fetchColumn();
            if(!$existing&&$count>=3){db()->rollBack();fail('Hai già fissato 3 viaggi. Rimuovine uno per fare spazio a un nuovo ricordo.');}
            query('INSERT INTO fil_v2.trip_favorites(user_id,trip_id) VALUES (?,?) ON CONFLICT DO NOTHING',[$uid,$tid]);
        }else query('DELETE FROM fil_v2.trip_favorites WHERE user_id=? AND trip_id=?',[$uid,$tid]);
        db()->commit();respond(['pinned'=>$data['pinned']]);
    }
    if ($action === 'save-trip') {
        $title=inputText($data,'title',120); $destination=inputText($data,'destination',150); $country=inputText($data,'country',80,false); $description=inputText($data,'description',4000,false);
        $start=dateValue($data,'start_date'); $end=dateValue($data,'end_date');
        if ($end && (!$start || $end<$start)) fail('La data di rientro deve seguire la partenza.');
        $cover=inputText($data,'cover',80);$id=(int)($data['id'] ?? 0);
        $old=$id?tripAccess($id,$uid,true):null;
        if (!in_array($cover,['coast','rome','barcelona','mountain'],true) && !(validCoverKey($cover)&&query('SELECT key FROM fil_v2.cover_images WHERE key=? AND user_id=?',[$cover,$uid])->fetchColumn())) fail('Copertina non valida.');
        db()->beginTransaction();
        $url=externalCover($data);

        if ($id) { tripAccess($id,$uid,true); query('UPDATE fil_v2.trips SET title=?,destination=?,country=?,description=?,start_date=?,end_date=?,cover=?,updated_at=now() WHERE id=?',[$title,$destination,$country,$description,$start,$end,$cover,$id]); }
        else $id=(int)query('INSERT INTO fil_v2.trips(user_id,title,destination,country,description,start_date,end_date,cover) VALUES (?,?,?,?,?,?,?,?) RETURNING id',[$uid,$title,$destination,$country,$description,$start,$end,$cover])->fetchColumn();
        saveUrl($id,$uid,$url);
        db()->commit();respond(['id'=>$id]);
    }
    if ($action === 'trip') {
        $id=(int)($_GET['id'] ?? 0); $t=tripAccess($id,$uid);
        $t['cover_url']=query('SELECT image_data FROM fil_v2.cover_images WHERE key=? AND user_id=?',['url3:'.$id,$t['user_id']])->fetchColumn()?:'';
        $t['pinned_at']=query('SELECT created_at FROM fil_v2.trip_favorites WHERE user_id=? AND trip_id=?',[$uid,$id])->fetchColumn()?:null;
        $t['entries']=query('SELECT * FROM fil_v2.entries WHERE trip_id=? ORDER BY day NULLS LAST,time,id',[$id])->fetchAll();
        $t['members']=query('SELECT u.name,u.email,u.id FROM fil_v2.trip_members m JOIN fil_v2.users u ON u.id=m.user_id WHERE m.trip_id=?',[$id])->fetchAll();
        if(!empty($t['start_date'])&&!empty($t['end_date'])&&$t['end_date']<date('Y-m-d')){foreach($t['entries'] as &$entry){$entry['stored_status']=$entry['status'];$entry['status']='completed';}unset($entry);}
        $t['is_owner']=(int)$t['user_id']===$uid; respond($t);
    }
    if ($action === 'delete-trip') { $id=(int)($data['id'] ?? 0); $old=tripAccess($id,$uid,true);db()->beginTransaction(); query('DELETE FROM fil_v2.trips WHERE id=?',[$id]);saveUrl($id,$uid,'');db()->commit(); respond(['ok'=>true]); }
    if ($action === 'save-entry') {
        $tid=(int)($data['trip_id'] ?? 0); tripAccess($tid,$uid,true);
        $kind=inputText($data,'kind',20); if (!in_array($kind,['place','transport','note','stay'],true)) fail('Tipo non valido.');
        $title=inputText($data,'title',180); $detail=inputText($data,'detail',4000,false); $day=dateValue($data,'day'); $time=inputText($data,'time',5,false);
        if ($time && !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/',$time)) fail('Orario non valido.');
        $status=inputText($data,'status',20); if (!in_array($status,['planned','confirmed','completed','cancelled'],true)) fail('Stato non valido.');
        $metadata=[];
        foreach (['note_type','service_id','service','place_id','from_place_id','to_place_id','after_entry_id','address','city','country','category','from_name','to_name','carrier','booking','segment_type','departure','arrival','actual_departure','actual_arrival','delay_minutes','delay_arrival_minutes','lat','lng','from_lat','from_lng','to_lat','to_lng'] as $key) {
            if (array_key_exists($key,$data)) $metadata[$key]=inputText($data,$key,500,false);
        }
        if (($metadata['after_entry_id']??'')!=='') {
            $anchor=query('SELECT id FROM fil_v2.entries WHERE id=? AND trip_id=?',[(int)$metadata['after_entry_id'],$tid])->fetchColumn();
            if(!$anchor || (int)$anchor===(int)($data['id']??0) || $kind!=='note') fail('Posizione della nota non valida.');
        }
        foreach (['lat'=>90,'lng'=>180,'from_lat'=>90,'from_lng'=>180,'to_lat'=>90,'to_lng'=>180] as $key=>$max) {
            if (($metadata[$key]??'')!=='' && (!is_numeric($metadata[$key]) || abs((float)$metadata[$key])>$max)) fail('Coordinate non valide: '.$key);
        }
        foreach (['departure','arrival','actual_departure','actual_arrival'] as $key) {
            if (($metadata[$key]??'')!=='' && !preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/',$metadata[$key])) fail('Data e ora non valide.');
        }
        foreach (['delay_minutes','delay_arrival_minutes'] as $key) if (($metadata[$key]??'')!=='' && !preg_match('/^-?\d{1,5}$/',$metadata[$key])) fail('Inserisci minuti interi: positivi per ritardo, negativi per anticipo.');
        if ($kind==='note' && isset($metadata['note_type'])) {
            $types=['generic'=>'Nota','food'=>'Cibo & Drink','transport'=>'Trasporto','booking'=>'Prenotazione','tip'=>'Consiglio','warning'=>'Avvertenza'];
            if(!isset($types[$metadata['note_type']]))fail('Tipo nota non valido.');
            $title=$types[$metadata['note_type']];
        }
        if ($kind==='transport') {
            unset($metadata['actual_departure'],$metadata['actual_arrival']);
            $existing=[];
            if(!empty($data['id']))$existing=json_decode(query('SELECT metadata FROM fil_v2.entries WHERE id=? AND trip_id=?',[(int)$data['id'],$tid])->fetchColumn()?:'{}',true);
            if(array_key_exists('service_id',$metadata))$metadata['service']='';
            $merged=array_merge($existing,$metadata);
            foreach(['departure'=>'delay_minutes','arrival'=>'delay_arrival_minutes'] as $planned=>$offset){
                if(!array_key_exists($planned,$metadata)&&!array_key_exists($offset,$metadata))continue;
                $value=$merged[$planned]??'';
                if($value===''||($merged[$offset]??'')===''){$metadata['actual_'.$planned]='';continue;}
                $dt=DateTimeImmutable::createFromFormat('!Y-m-d\TH:i',str_replace(' ','T',substr($value,0,16)));
                if(!$dt || $dt->format('Y-m-d\TH:i')!==str_replace(' ','T',substr($value,0,16)))fail('Data e ora non valide.');
                $minutes=(int)($merged[$offset]??0);
                $metadata['actual_'.$planned]=$dt->modify(($minutes>=0?'+':'').$minutes.' minutes')->format('Y-m-d\TH:i');
            }
        }
        $id=(int)($data['id'] ?? 0);
        db()->beginTransaction();
        if($id&&!query('SELECT id FROM fil_v2.entries WHERE id=? AND trip_id=? FOR UPDATE',[$id,$tid])->fetchColumn())fail('Tappa non disponibile.',404);
        if ($id) query('UPDATE fil_v2.entries SET kind=?,title=?,detail=?,day=?,time=?,status=? WHERE id=? AND trip_id=?',[$kind,$title,$detail,$day,$time,$status,$id,$tid]);
        else $id=(int)query('INSERT INTO fil_v2.entries(trip_id,kind,title,detail,day,time,status) VALUES (?,?,?,?,?,?,?) RETURNING id',[$tid,$kind,$title,$detail,$day,$time,$status])->fetchColumn();
        query('UPDATE fil_v2.entries SET metadata=metadata || ?::jsonb WHERE id=? AND trip_id=?',[json_encode((object)$metadata,JSON_THROW_ON_ERROR),$id,$tid]);
        db()->commit();respond(['id'=>$id]);
    }
    if ($action === 'delete-entry') { $tid=(int)($data['trip_id'] ?? 0); tripAccess($tid,$uid,true); query('DELETE FROM fil_v2.entries WHERE id=? AND trip_id=?',[(int)($data['id'] ?? 0),$tid]); respond(['ok'=>true]); }
    if ($action === 'share') {
        $tid=(int)($data['trip_id'] ?? 0); tripAccess($tid,$uid,true); $email=emailValue($data);
        $member=query('SELECT id FROM fil_v2.users WHERE email=? AND active=true',[$email])->fetchColumn();
        if (!$member) fail('Questa persona non è ancora iscritta. Invitala prima nella community.');
        if ((int)$member===$uid) fail('Sei già il proprietario di questo viaggio.');
        query('INSERT INTO fil_v2.trip_members(trip_id,user_id) VALUES (?,?) ON CONFLICT DO NOTHING',[$tid,$member]); respond(['ok'=>true]);
    }
    if ($action === 'unshare') { $tid=(int)($data['trip_id'] ?? 0); tripAccess($tid,$uid,true); query('DELETE FROM fil_v2.trip_members WHERE trip_id=? AND user_id=?',[$tid,(int)($data['user_id'] ?? 0)]); query('DELETE FROM fil_v2.trip_favorites WHERE trip_id=? AND user_id=?',[$tid,(int)($data['user_id'] ?? 0)]); respond(['ok'=>true]); }
    if ($action === 'invitations') respond(query('SELECT i.id,i.email,i.created_at,i.expires_at,i.accepted_at,i.revoked_at FROM fil_v2.invitations i WHERE invited_by=? ORDER BY created_at DESC',[$uid])->fetchAll());
    if ($action === 'invite') {
        rateLimit('invite',20); $email=trim($data['email']??'')!==''?emailValue($data):'';
        if (query('SELECT id FROM fil_v2.users WHERE email=?',[$email])->fetch()) fail('Questa persona ha già un account.');
        db()->beginTransaction();
        if (!query('SELECT id FROM fil_v2.users WHERE id=? AND active AND session_version=? FOR UPDATE',[$uid,$_SESSION['version']])->fetchColumn()) fail('Accedi di nuovo.',401);
        $count=(int)query("SELECT count(*) FROM fil_v2.invitations WHERE invited_by=? AND created_at>now()-interval '30 days'",[$uid])->fetchColumn();
        if ($u['role']!=='admin' && $count>=5) { db()->rollBack(); fail('Hai utilizzato i tuoi 5 inviti degli ultimi 30 giorni.'); }
        if ($email!=='' && query('SELECT 1 FROM fil_v2.invitations WHERE invited_by=? AND email=? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>now()',[$uid,$email])->fetchColumn())fail('Esiste già un invito attivo per questa persona. Revocalo prima di inviarne un altro.');
        $token=bin2hex(random_bytes(32));
        query('INSERT INTO fil_v2.invitations(email,token_hash,invited_by) VALUES (?,?,?)',[$email,hash('sha256',$token),$uid]); audit($uid,'Invito creato'); db()->commit();
        $url=rtrim($config['app_url'],'/').(($config['lang']??'it')==='en'?'/en.html':'/').'#invite/'.$token;
        $delivery=sendInvitationMail($config,$email,$u['name'],$url);
        respond(['url'=>$url,'email_delivery'=>$delivery]);
    }
    if ($action === 'revoke') { query('UPDATE fil_v2.invitations SET revoked_at=now() WHERE id=? AND invited_by=? AND accepted_at IS NULL',[(int)($data['id'] ?? 0),$uid]); respond(['ok'=>true]); }
    if ($action === 'profile') {
        $name=inputText($data,'name',80); query('UPDATE fil_v2.users SET name=? WHERE id=?',[$name,$uid]);
        respond(['user'=>currentUser()]);
    }
    if ($action === 'password') {
        rateLimit('password',10); $old=inputText($data,'old_password',200); $new=inputText($data,'password',200);
        if ($new!==inputText($data,'confirm_password',200)) fail('Le password non coincidono.');
        if (strlen($new)>72) fail('Usa al massimo 72 byte per la password.');
        if (strlen($new)<12) fail('La nuova password deve avere almeno 12 caratteri.');
        $hash=query('SELECT password_hash FROM fil_v2.users WHERE id=?',[$uid])->fetchColumn();
        if (!password_verify($old,$hash)) fail('La password attuale non è corretta.');
        $version=query('UPDATE fil_v2.users SET password_hash=?, session_version=session_version+1 WHERE id=? AND active AND session_version=? RETURNING session_version',[password_hash($new,PASSWORD_DEFAULT),$uid,$_SESSION['version']])->fetchColumn();
        if (!$version) fail('Accedi di nuovo.',401);
        bindAccountSession($uid,(int)$version);
        respond(['ok'=>true,'csrf'=>$_SESSION['csrf']]);
    }
    if ($action === 'admin') {
        requireAdmin(); respond(['users'=>query('SELECT id,name,email,role,active,created_at FROM fil_v2.users ORDER BY created_at DESC')->fetchAll(),'invitations'=>query('SELECT id,email,created_at,expires_at,accepted_at,revoked_at FROM fil_v2.invitations ORDER BY created_at DESC LIMIT 100')->fetchAll(),'logs'=>query('SELECT a.event,a.created_at,u.name FROM fil_v2.audit_log a LEFT JOIN fil_v2.users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 30')->fetchAll()]);
    }
    if ($action === 'admin-user') {
        requireAdmin(); $id=(int)($data['id'] ?? 0);
        if ($id===$uid) fail('Non puoi sospendere il tuo account.');
        if (!is_bool($data['active'] ?? null)) fail('Stato account non valido.');
        db()->beginTransaction();
        $changed=query("UPDATE fil_v2.users SET session_version=session_version+1,active=? WHERE id=? AND role<>'admin' RETURNING id",[$data['active']?'true':'false',$id])->fetchColumn();
        if (!$changed) fail('Membro non disponibile.',404);
        if (!$data['active']) query('UPDATE fil_v2.invitations SET revoked_at=now() WHERE invited_by=? AND accepted_at IS NULL AND revoked_at IS NULL',[$id]);
        audit($uid,'Stato membro aggiornato');
        db()->commit();
        respond(['ok'=>true]);
    }
    if ($action === 'admin-revoke') { requireAdmin(); query('UPDATE fil_v2.invitations SET revoked_at=now() WHERE id=? AND accepted_at IS NULL',[(int)($data['id'] ?? 0)]); audit($uid,'Invito revocato'); respond(['ok'=>true]); }
    fail('Operazione non disponibile.',404);
} catch (JsonException $e) { fail('Richiesta non valida.',400); }
catch (Throwable $e) {
    if(isset($u)) { try { if (db()->inTransaction()) db()->rollBack(); } catch (Throwable $ignored) {} }
    error_log('Application API failure: ' . get_class($e) . ' code=' . $e->getCode() . ' line=' . $e->getLine());

    fail('Il servizio non è disponibile al momento. Riprova tra poco.',503);
}
