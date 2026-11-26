<?php
declare(strict_types=1);

namespace App\Services;

use App\Models\User;
use App\Repositories\LoginAttemptRepository;
use App\Repositories\UserRepository;
use App\Utils\HttpException;

/** Регистрация, вход и выдача токенов. */
final class AuthService
{
    private UserRepository $users;
    private LoginAttemptRepository $attempts;
    private array $config;

    public function __construct()
    {
        $this->users = new UserRepository();
        $this->attempts = new LoginAttemptRepository();
        $this->config = require dirname(__DIR__) . '/config/app.php';
    }

    /** Регистрация всегда создаёт роль «Посетитель» — роль из запроса игнорируется. */
    public function register(array $data): array
    {
        if ($this->users->emailExists($data['email'])) {
            throw HttpException::validation(['email' => 'Пользователь с таким email уже зарегистрирован']);
        }
        $id = $this->users->create(
            $data['name'],
            $data['email'],
            $data['phone'] ?? null,
            password_hash($data['password'], PASSWORD_DEFAULT),
            'user'
        );
        return $this->users->findById($id);
    }

    public function login(string $email, string $password, string $ip): array
    {
        $max = (int)$this->config['login_max_attempts'];
        $minutes = (int)$this->config['login_lock_minutes'];
        if ($this->attempts->recentFailures($ip, $email, $minutes) >= $max || $this->attempts->recentFailuresFromIp($ip, $minutes) >= $max * 6) {
            throw new HttpException(429, "Слишком много попыток входа. Повторите через {$minutes} минут");
        }
        $record = $this->users->findByEmailWithPassword($email);
        // password_verify выполняется всегда, чтобы время ответа не выдавало существование email
        $hash = $record['password_hash'] ?? '$2y$10$usesomesillystringfore7hnbRJHxXVLeakoG8K30oukPsA.ztMG';
        if (!password_verify($password, $hash) || !$record) {
            $this->attempts->record($ip, $email);
            throw HttpException::unauthorized('Неверный email или пароль');
        }
        if ($record['status'] !== 'active') {
            throw HttpException::forbidden('Аккаунт заблокирован администратором');
        }
        if (password_needs_rehash($record['password_hash'], PASSWORD_DEFAULT)) {
            $this->users->updatePassword((int)$record['id'], password_hash($password, PASSWORD_DEFAULT));
        }
        $this->attempts->clear($ip, $email);
        $this->users->touchLogin((int)$record['id']);
        return $this->users->findById((int)$record['id']);
    }

    /** Выдаёт JWT, устанавливает httpOnly-cookie и возвращает данные для клиента. */
    public function startSession(array $user): array
    {
        $issued = (new TokenService())->issue($user);
        setcookie($this->config['cookie_name'], $issued['token'], [
            'expires' => $issued['expires'],
            'path' => '/',
            'secure' => (bool)$this->config['cookie_secure'],
            'httponly' => true,
            'samesite' => $this->config['cookie_samesite'],
        ]);
        return ['user' => User::toArray($user), 'csrf_token' => $issued['csrf'], 'expires_at' => date(DATE_ATOM, $issued['expires'])];
    }

    public function endSession(): void
    {
        setcookie($this->config['cookie_name'], '', [
            'expires' => time() - 3600,
            'path' => '/',
            'secure' => (bool)$this->config['cookie_secure'],
            'httponly' => true,
            'samesite' => $this->config['cookie_samesite'],
        ]);
    }
}
