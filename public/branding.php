<?php
require dirname(__DIR__).'/server/bootstrap.php';
header('Content-Type: application/javascript; charset=utf-8');
header('Cache-Control: no-cache');
echo 'window.experiencesBrand = ', json_encode([
    'name' => appName($config),
    'contact' => filter_var($config['contact_email'] ?? '', FILTER_VALIDATE_EMAIL) ?: '',
], JSON_HEX_TAG | JSON_THROW_ON_ERROR), ';';
