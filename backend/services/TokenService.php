<?php
declare(strict_types=1);

namespace App\Services;

use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use RuntimeException;
use Throwable;

/** Выпуск и проверка JWT (HS256). CSRF-токен хранится внутри подписанного JWT. */
final class TokenService
{
    private string $secret;
    private int $ttl;

    public function __construct()
    {
        $config = require dirname(__DIR__) . '/config/app.php';
        $this->secret = (string)$config['jwt_secret'];
        $this->ttl = (int)$config['jwt_ttl'];
        if (strlen($this->secret) < 32) {
            throw new RuntimeException('JWT_SECRET должен содержать не менее 32 символов. Проверьте backend/.env');
        }
    }

    /** @return array{token:string, csrf:string, expires:int} */
    public function issue(array $user): array
    {
        $now = time();
        $csrf = bin2hex(random_bytes(24));
        $payload = [
            'iss' => 'estatehub',
            'sub' => (int)$user['id'],
            'role' => $user['role'],
            'csrf' => $csrf,
            'iat' => $now,
            'exp' => $now + $this->ttl,
        ];
        return ['token' => JWT::encode($payload, $this->secret, 'HS256'), 'csrf' => $csrf, 'expires' => $now + $this->ttl];
    }

    public function decode(string $token): ?array
    {
        try {
            return (array)JWT::decode($token, new Key($this->secret, 'HS256'));
        } catch (Throwable) {
            return null;
        }
    }

    public function ttl(): int
    {
        return $this->ttl;
    }
}
