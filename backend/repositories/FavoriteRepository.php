<?php
declare(strict_types=1);

namespace App\Repositories;

final class FavoriteRepository extends BaseRepository
{
    public function ids(int $userId): array
    {
        return array_map('intval', array_column(
            $this->fetchAll('SELECT property_id FROM favorites WHERE user_id = :u ORDER BY created_at DESC', [':u' => $userId]),
            'property_id'
        ));
    }

    public function add(int $userId, int $propertyId): void
    {
        $this->execute('INSERT IGNORE INTO favorites (user_id, property_id) VALUES (:u, :p)', [':u' => $userId, ':p' => $propertyId]);
    }

    public function remove(int $userId, int $propertyId): void
    {
        $this->execute('DELETE FROM favorites WHERE user_id = :u AND property_id = :p', [':u' => $userId, ':p' => $propertyId]);
    }
}
