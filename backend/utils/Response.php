<?php
declare(strict_types=1);

namespace App\Utils;

/** Формирование JSON-ответов API. */
final class Response
{
    private static array $cookies = [];

    public static function json(mixed $data, int $status = 200): never
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION);
        exit;
    }

    public static function ok(mixed $data = null, array $meta = []): never
    {
        $payload = ['data' => $data];
        if ($meta) {
            $payload['meta'] = $meta;
        }
        self::json($payload, 200);
    }

    public static function created(mixed $data = null): never
    {
        self::json(['data' => $data], 201);
    }

    public static function message(string $message, int $status = 200, mixed $data = null): never
    {
        self::json(['message' => $message, 'data' => $data], $status);
    }

    public static function noContent(): never
    {
        http_response_code(204);
        exit;
    }

    public static function error(int $status, string $message, array $errors = []): never
    {
        $payload = ['error' => ['status' => $status, 'message' => $message]];
        if ($errors) {
            $payload['error']['fields'] = $errors;
        }
        self::json($payload, $status);
    }
}
