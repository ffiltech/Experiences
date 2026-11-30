<?php
declare(strict_types=1);
ini_set('display_errors', '0');
date_default_timezone_set('Europe/Rome');
$configPath = getenv('EXPERIENCES_CONFIG') ?: dirname(__DIR__) . '/.private/config.php';
$config = is_file($configPath) ? require $configPath : [];
$config['database_url'] = getenv('DATABASE_URL') ?: ($config['database_url'] ?? '');
function db(): PDO {
    global $config;
    static $pdo;
    if ($pdo) return $pdo;
    $u = parse_url($config['database_url']);
    if (!$u || empty($u['host']) || empty($u['user'])) throw new RuntimeException('Database configuration missing');
    $dsn = 'pgsql:host=' . $u['host'] . ';port=' . ($u['port'] ?? 5432) . ';dbname=' . ltrim($u['path'], '/') . ';sslmode=require;channel_binding=require;connect_timeout=10';
    $pdo = new PDO($dsn, rawurldecode($u['user']), rawurldecode($u['pass'] ?? ''), [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES=>false, PDO::PGSQL_ATTR_DISABLE_PREPARES=>true]);
    return $pdo;
}
function query(string $sql, array $args = []): PDOStatement {
    $s = db()->prepare($sql); $s->execute($args); return $s;
}
function fail(string $message, int $status = 400): never {
    http_response_code($status); echo json_encode(['error'=>$message]); exit;
}
function respond(mixed $data): never { echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR); exit; }
function inputText(array $data, string $key, int $max = 255, bool $required = true): string {
    if (!is_string($data[$key] ?? '')) fail('Formato non valido: ' . $key);
    $v = trim($data[$key] ?? '');
    if (($required && $v === '') || mb_strlen($v) > $max) fail('Controlla il campo ' . $key . '.');
    return $v;
}
function emailValue(array $data): string {
    $v = strtolower(inputText($data, 'email'));
    if (!filter_var($v, FILTER_VALIDATE_EMAIL)) fail('Inserisci un indirizzo email valido.');
    return $v;
}
function dateValue(array $data, string $key): ?string {
    $v = inputText($data, $key, 10, false);
    if ($v === '') return null;
    $d = DateTimeImmutable::createFromFormat('!Y-m-d', $v);
    if (!$d || $d->format('Y-m-d') !== $v) fail('Data non valida.');
    return $v;
}
function bindAccountSession(int $id, int $version): void {
    session_regenerate_id(true);
    $_SESSION=['uid'=>$id,'version'=>$version,'started'=>time(),'last_seen'=>time(),'csrf'=>bin2hex(random_bytes(32))];
}
function currentUser(): ?array {
    if (!isset($_SESSION['uid'])) return null;
    $now=time();
    $user=null;
    if ($now-($_SESSION['last_seen'] ?? 0)<1800 && $now-($_SESSION['started'] ?? 0)<43200) {
        $user=query('SELECT id,name,email,role,active,invite_tip_dismissed FROM fil_v2.users WHERE id=? AND active AND session_version=?',[$_SESSION['uid'],$_SESSION['version'] ?? 0])->fetch();
    }
    if (!$user) {
        $_SESSION=['csrf'=>bin2hex(random_bytes(32))];
        return null;
    }
    $_SESSION['last_seen']=$now;
    return $user;
}
function requireUser(): array { $u = currentUser(); if (!$u) fail('Accedi per continuare.', 401); return $u; }
function requireAdmin(): array { $u = requireUser(); if ($u['role'] !== 'admin') fail('Area riservata all’amministratore.',403); return $u; }
function tripAccess(int $id, int $uid, bool $owner = false): array {
    $sql = 'SELECT t.* FROM fil_v2.trips t WHERE t.id = ? AND (t.user_id = ?';
    $args = [$id, $uid];
    if (!$owner) { $sql .= ' OR EXISTS (SELECT 1 FROM fil_v2.trip_members m WHERE m.trip_id=t.id AND m.user_id=?)'; $args[] = $uid; }
    $t = query($sql . ')', $args)->fetch();
    if (!$t) fail('Viaggio non disponibile.',404);
    return $t;
}
function audit(int $uid, string $event): void { query('INSERT INTO fil_v2.audit_log (user_id, event) VALUES (?,?)',[$uid,$event]); }
function rateLimit(string $scope, int $limit, ?string $bucket=null): void {
    $key = hash('sha256', $scope . '|' . ($bucket ?? $_SERVER['REMOTE_ADDR'] ?? 'cli'));
    $r = query("INSERT INTO fil_v2.rate_limits (key, hits, expires_at) VALUES (?, 1, now()+interval '30 minutes') ON CONFLICT (key) DO UPDATE SET hits=CASE WHEN fil_v2.rate_limits.expires_at < now() THEN 1 ELSE fil_v2.rate_limits.hits+1 END, expires_at=CASE WHEN fil_v2.rate_limits.expires_at < now() THEN now()+interval '30 minutes' ELSE fil_v2.rate_limits.expires_at END RETURNING hits",[$key])->fetch();
    if ((int)$r['hits'] > $limit) fail('Troppi tentativi. Riprova tra 30 minuti.',429);
}

function appName(array $config): string {
    return trim(trim($config['nickname'] ?? '').' Experiences');
}

function verificationIsCurrent(array $challenge,string $token,string $email,int $now): bool {
    return ($challenge['invite'] ?? '')===hash('sha256',$token)
        && ($challenge['email'] ?? '')===$email
        && $now-($challenge['sent'] ?? 0)<600
        && ($challenge['tries'] ?? 5)<5;
}
