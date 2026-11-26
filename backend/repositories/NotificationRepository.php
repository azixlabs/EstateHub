<?php
declare(strict_types=1);

namespace App\Repositories;

final class NotificationRepository extends BaseRepository
{
    public function create(int $userId, string $type, string $title, ?string $body = null, ?string $link = null): void
    {
        $this->execute(
            'INSERT INTO notifications (user_id, type, title, body, link) VALUES (:u, :t, :title, :b, :l)',
            [':u' => $userId, ':t' => $type, ':title' => mb_substr($title, 0, 190), ':b' => $body ? mb_substr($body, 0, 500) : null, ':l' => $link]
        );
    }

    public function forUser(int $userId, int $limit = 30): array
    {
        return $this->fetchAll(
            "SELECT id, type, title, body, link, is_read, created_at FROM notifications WHERE user_id = :u ORDER BY created_at DESC, id DESC LIMIT {$limit}",
            [':u' => $userId]
        );
    }

    public function unreadCount(int $userId): int
    {
        return (int)$this->fetchValue('SELECT COUNT(*) FROM notifications WHERE user_id = :u AND is_read = 0', [':u' => $userId]);
    }

    public function markRead(int $userId, int $id): int
    {
        return $this->execute('UPDATE notifications SET is_read = 1 WHERE id = :id AND user_id = :u', [':id' => $id, ':u' => $userId]);
    }

    public function markAllRead(int $userId): void
    {
        $this->execute('UPDATE notifications SET is_read = 1 WHERE user_id = :u AND is_read = 0', [':u' => $userId]);
    }
}
