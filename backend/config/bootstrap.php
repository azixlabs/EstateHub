<?php
declare(strict_types=1);

use App\Utils\Env;

require_once dirname(__DIR__) . '/vendor/autoload.php';

Env::load(dirname(__DIR__));
date_default_timezone_set('Asia/Bishkek');

return require __DIR__ . '/app.php';
