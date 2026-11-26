<?php
declare(strict_types=1);

/**
 * EstateHub REST API — единая точка входа (front controller).
 * Локально:  php -S localhost:8000 -t public public/index.php
 */

use App\Middleware\AuthMiddleware;
use App\Middleware\CorsMiddleware;
use App\Middleware\CsrfMiddleware;
use App\Services\UploadService;
use App\Utils\HttpException;
use App\Utils\Request;
use App\Utils\Response;
use App\Utils\Router;

$config = require dirname(__DIR__) . '/config/bootstrap.php';

ini_set('display_errors', '0');
error_reporting(E_ALL);
set_error_handler(static function (int $severity, string $message, string $file, int $line): bool {
    if (!(error_reporting() & $severity)) {
        return false;
    }
    throw new ErrorException($message, 0, $severity, $file, $line);
});

CorsMiddleware::handle($config);
CorsMiddleware::securityHeaders();

try {
    $request = Request::fromGlobals();

    if ($request->method === 'GET' && str_starts_with($request->path, '/uploads/')) {
        (new UploadService())->serve(basename($request->path));
    }
    if ($request->path === '/' || $request->path === '/api') {
        Response::ok(['name' => 'EstateHub API', 'version' => '1.0.0', 'docs' => '/README.md#api']);
    }

    AuthMiddleware::authenticate($request);
    CsrfMiddleware::handle($request);

    $router = new Router();
    require dirname(__DIR__) . '/routes/api.php';
    $router->dispatch($request);
} catch (HttpException $e) {
    Response::error($e->getStatus(), $e->getMessage(), $e->getErrors());
} catch (PDOException $e) {
    error_log('[EstateHub] DB error: ' . $e->getMessage());
    $message = $config['debug'] ? 'Ошибка базы данных: ' . $e->getMessage() : 'Ошибка базы данных. Попробуйте позже';
    Response::error(500, $message);
} catch (Throwable $e) {
    error_log('[EstateHub] ' . $e::class . ': ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    $message = $config['debug'] ? $e->getMessage() : 'Внутренняя ошибка сервера';
    Response::error(500, $message);
}
