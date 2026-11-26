<?php
declare(strict_types=1);

namespace App\Middleware;

use App\Utils\HttpException;
use App\Utils\Request;

/**
 * CSRF-защита для cookie-авторизации.
 * Изменяющие запросы должны передавать заголовок X-CSRF-Token,
 * совпадающий с токеном, подписанным внутри JWT.
 */
final class CsrfMiddleware
{
    private const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];
    private const EXEMPT = ['/api/auth/login', '/api/auth/register'];

    public static function handle(Request $request): void
    {
        if (in_array($request->method, self::SAFE_METHODS, true) || in_array($request->path, self::EXEMPT, true)) {
            return;
        }
        if (!$request->isCookieAuth()) {
            return;
        }
        $expected = (string)($request->claims()['csrf'] ?? '');
        $provided = (string)$request->header('x-csrf-token');
        if ($expected === '' || !hash_equals($expected, $provided)) {
            throw new HttpException(419, 'Сессия устарела. Обновите страницу и повторите действие');
        }
    }
}
