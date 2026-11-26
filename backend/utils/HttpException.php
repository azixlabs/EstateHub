<?php
declare(strict_types=1);

namespace App\Utils;

use RuntimeException;

/** Исключение, которое превращается в JSON-ответ с нужным HTTP-кодом. */
class HttpException extends RuntimeException
{
    public function __construct(
        int $status,
        string $message,
        private readonly array $errors = []
    ) {
        parent::__construct($message, $status);
    }

    public function getStatus(): int
    {
        return $this->getCode();
    }

    public function getErrors(): array
    {
        return $this->errors;
    }

    public static function badRequest(string $message = 'Некорректный запрос', array $errors = []): self
    {
        return new self(400, $message, $errors);
    }

    public static function unauthorized(string $message = 'Требуется авторизация'): self
    {
        return new self(401, $message);
    }

    public static function forbidden(string $message = 'Недостаточно прав для выполнения действия'): self
    {
        return new self(403, $message);
    }

    public static function notFound(string $message = 'Ресурс не найден'): self
    {
        return new self(404, $message);
    }

    public static function conflict(string $message): self
    {
        return new self(409, $message);
    }

    public static function validation(array $errors, string $message = 'Проверьте правильность заполнения полей'): self
    {
        return new self(422, $message, $errors);
    }
}
