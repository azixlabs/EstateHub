<?php
declare(strict_types=1);

namespace App\Repositories;

final class LoginAttemptRepository extends BaseRepository
{
    /** Неудачные попытки для пары IP + email (защита конкретного аккаунта). */
    public function recentFailures(string $ip, string $email, int $minutes): int
    {
        return (int)$this->fetchValue(
            "SELECT COUNT(*) FROM login_attempts WHERE ip_address = :ip AND email = :email AND attempted_at > NOW() - INTERVAL {$minutes} MINUTE",
            [':ip' => $ip, ':email' => $email]
        );
    }

    /** Все неудачные попытки с IP (защита от перебора разных аккаунтов). */
    public function recentFailuresFromIp(string $ip, int $minutes): int
    {
        return (int)$this->fetchValue(
            "SELECT COUNT(*) FROM login_attempts WHERE ip_address = :ip AND attempted_at > NOW() - INTERVAL {$minutes} MINUTE",
            [':ip' => $ip]
        );
    }

    public function record(string $ip, string $email): void
    {
        $this->execute('INSERT INTO login_attempts (ip_address, email) VALUES (:ip, :email)', [':ip' => $ip, ':email' => $email]);
    }

    public function clear(string $ip, string $email): void
    {
        $this->execute('DELETE FROM login_attempts WHERE ip_address = :ip AND email = :email', [':ip' => $ip, ':email' => $email]);
        $this->execute('DELETE FROM login_attempts WHERE attempted_at < NOW() - INTERVAL 1 DAY');
    }
}
