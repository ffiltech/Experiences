<?php
if (PHP_SAPI !== 'cli') exit;
require __DIR__.'/../server/bootstrap.php';
db()->exec('ALTER TABLE fil_v2.users ADD COLUMN IF NOT EXISTS session_version bigint NOT NULL DEFAULT 1');
