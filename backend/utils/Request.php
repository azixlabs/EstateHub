<?php
declare(strict_types=1);

namespace App\Utils;

/** Обёртка над входящим HTTP-запросом. */
final class Request
{
    private array $params = [];
    private ?array $user = null;
    private ?array $tokenClaims = null;
    private bool $cookieAuth = false;
    private ?array $jsonBody = null;

    public function __construct(
        public readonly string $method,
        public readonly string $path,
        private readonly array $query,
        private readonly array $headers,
        private readonly string $rawBody,
        private readonly array $files,
        private readonly array $cookies,
        private readonly string $ip
    ) {
    }

    public static function fromGlobals(): self
    {
        $uri = $_SERVER['REQUEST_URI'] ?? '/';
        $path = parse_url($uri, PHP_URL_PATH) ?: '/';
        // Поддержка запуска в подкаталоге (XAMPP: /estatehub/backend/public/api/...)
        $apiPos = strpos($path, '/api/');
        if ($apiPos !== false) {
            $path = substr($path, $apiPos);
        } elseif (($upPos = strpos($path, '/uploads/')) !== false) {
            $path = substr($path, $upPos);
        }
        $headers = [];
        foreach ($_SERVER as $key => $value) {
            if (str_starts_with($key, 'HTTP_')) {
                $headers[strtolower(str_replace('_', '-', substr($key, 5)))] = (string)$value;
            }
        }
        if (isset($_SERVER['CONTENT_TYPE'])) {
            $headers['content-type'] = (string)$_SERVER['CONTENT_TYPE'];
        }
        if (!isset($headers['authorization']) && function_exists('apache_request_headers')) {
            foreach (apache_request_headers() as $k => $v) {
                if (strtolower($k) === 'authorization') {
                    $headers['authorization'] = $v;
                }
            }
        }

        return new self(
            strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET'),
            rtrim($path, '/') ?: '/',
            $_GET,
            $headers,
            (string)file_get_contents('php://input'),
            $_FILES,
            $_COOKIE,
            (string)($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0')
        );
    }

    public function query(string $key, mixed $default = null): mixed
    {
        $value = $this->query[$key] ?? $default;
        return is_string($value) ? trim($value) : $value;
    }

    public function allQuery(): array
    {
        return $this->query;
    }

    public function header(string $name): ?string
    {
        return $this->headers[strtolower($name)] ?? null;
    }

    public function cookie(string $name): ?string
    {
        $value = $this->cookies[$name] ?? null;
        return is_string($value) ? $value : null;
    }

    public function json(): array
    {
        if ($this->jsonBody === null) {
            $contentType = $this->header('content-type') ?? '';
            if ($this->rawBody === '') {
                $this->jsonBody = [];
            } elseif (str_contains($contentType, 'application/json')) {
                $decoded = json_decode($this->rawBody, true);
                if (!is_array($decoded)) {
                    throw HttpException::badRequest('Тело запроса должно быть корректным JSON');
                }
                $this->jsonBody = $decoded;
            } else {
                $this->jsonBody = $_POST;
            }
        }
        return $this->jsonBody;
    }

    public function input(string $key, mixed $default = null): mixed
    {
        return $this->json()[$key] ?? $default;
    }

    public function files(): array
    {
        return $this->files;
    }

    public function ip(): string
    {
        return $this->ip;
    }

    public function setParams(array $params): void
    {
        $this->params = $params;
    }

    public function param(string $key): ?string
    {
        return $this->params[$key] ?? null;
    }

    public function intParam(string $key): int
    {
        $value = $this->params[$key] ?? '';
        if (!ctype_digit((string)$value)) {
            throw HttpException::notFound();
        }
        return (int)$value;
    }

    public function setUser(?array $user, ?array $claims = null, bool $viaCookie = false): void
    {
        $this->user = $user;
        $this->tokenClaims = $claims;
        $this->cookieAuth = $viaCookie;
    }

    public function user(): ?array
    {
        return $this->user;
    }

    /** Текущий пользователь; бросает 401, если запрос анонимный. */
    public function requireUser(): array
    {
        if ($this->user === null) {
            throw HttpException::unauthorized();
        }
        return $this->user;
    }

    public function claims(): ?array
    {
        return $this->tokenClaims;
    }

    public function isCookieAuth(): bool
    {
        return $this->cookieAuth;
    }

    public function userId(): ?int
    {
        return $this->user ? (int)$this->user['id'] : null;
    }

    public function role(): ?string
    {
        return $this->user['role'] ?? null;
    }
}
