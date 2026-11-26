<?php
declare(strict_types=1);

use App\Utils\Env;

return [
    'env' => Env::get('APP_ENV', 'production'),
    'debug' => Env::bool('APP_DEBUG', false),
    'url' => rtrim(Env::get('APP_URL', 'http://localhost:8000'), '/'),
    'frontend_url' => rtrim(Env::get('FRONTEND_URL', 'http://localhost:3000'), '/'),
    'cors_origins' => array_filter(array_map('trim', explode(',', Env::get('CORS_ALLOWED_ORIGINS', 'http://localhost:3000,http://127.0.0.1:3000')))),
    'jwt_secret' => Env::get('JWT_SECRET', ''),
    'jwt_ttl' => Env::int('JWT_TTL', 60 * 60 * 24 * 7),
    'cookie_name' => Env::get('AUTH_COOKIE_NAME', 'eh_token'),
    'cookie_secure' => Env::bool('AUTH_COOKIE_SECURE', false),
    'cookie_samesite' => Env::get('AUTH_COOKIE_SAMESITE', 'Lax'),
    'login_max_attempts' => Env::int('LOGIN_MAX_ATTEMPTS', 5),
    'login_lock_minutes' => Env::int('LOGIN_LOCK_MINUTES', 15),
    'upload_max_bytes' => Env::int('UPLOAD_MAX_MB', 5) * 1024 * 1024,
    'upload_dir' => dirname(__DIR__) . '/uploads',
];
