<?php
declare(strict_types=1);

namespace App\Repositories;

final class SettingsRepository extends BaseRepository
{
    private static ?array $cache = null;

    public function all(): array
    {
        if (self::$cache === null) {
            self::$cache = [];
            foreach ($this->fetchAll('SELECT setting_key, setting_value FROM settings') as $row) {
                self::$cache[$row['setting_key']] = $row['setting_value'];
            }
        }
        return self::$cache;
    }

    public function get(string $key, ?string $default = null): ?string
    {
        return $this->all()[$key] ?? $default;
    }

    public function usdRate(): float
    {
        $rate = (float)$this->get('usd_rate', '87.5');
        return $rate > 0 ? $rate : 87.5;
    }

    public function set(string $key, string $value): void
    {
        $this->execute(
            'INSERT INTO settings (setting_key, setting_value) VALUES (:k, :v)
             ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)',
            [':k' => $key, ':v' => $value]
        );
        self::$cache = null;
    }
}
