<?php
declare(strict_types=1);

namespace App\Middleware;

use App\Repositories\UserRepository;
use App\Services\TokenService;
use App\Utils\HttpException;
use App\Utils\Request;
use Closure;

/**
 * Аутентификация (JWT из httpOnly-cookie или заголовка Authorization: Bearer)
 * и проверка ролей на стороне сервера.
 */
final class AuthMiddleware
{
    /** Определяет пользователя для каждого запроса (если токен валиден). */
    public static function authenticate(Request $request): void
    {
        $config = require dirname(__DIR__) . '/config/app.php';
        $token = null;
        $viaCookie = false;
        $header = $request->header('authorization');
        if ($header && preg_match('/^Bearer\s+(\S+)$/i', $header, $m)) {
            $token = $m[1];
        } elseif ($cookie = $request->cookie($config['cookie_name'])) {
            $token = $cookie;
            $viaCookie = true;
        }
        if (!$token) {
            return;
        }
        $claims = (new TokenService())->decode($token);
        if (!$claims || empty($claims['sub'])) {
            return;
        }
        $user = (new UserRepository())->findById((int)$claims['sub']);
        if (!$user || $user['status'] !== 'active') {
            return;
        }
        $request->setUser($user, $claims, $viaCookie);
    }

    /** Требует авторизацию. */
    public static function required(): Closure
    {
        return static function (Request $request): void {
            $request->requireUser();
        };
    }

    /** Требует одну из перечисленных ролей. */
    public static function roles(string ...$roles): Closure
    {
        return static function (Request $request) use ($roles): void {
            $user = $request->requireUser();
            if (!in_array($user['role'], $roles, true)) {
                throw HttpException::forbidden();
            }
        };
    }
}
