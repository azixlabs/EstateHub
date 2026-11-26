<?php
declare(strict_types=1);

namespace App\Repositories;

final class ReviewRepository extends BaseRepository
{
    private const SELECT = 'SELECT rv.id, rv.user_id, rv.realtor_id, rv.author_name, rv.author_role, rv.rating, rv.text, rv.is_demo, rv.is_published, rv.created_at,
            u.name AS realtor_name, u.avatar_url AS realtor_avatar
        FROM reviews rv LEFT JOIN users u ON u.id = rv.realtor_id';

    public function published(?int $realtorId = null, int $limit = 12): array
    {
        $params = [];
        $where = 'rv.is_published = 1';
        if ($realtorId) {
            $where .= ' AND rv.realtor_id = :r';
            $params[':r'] = $realtorId;
        }
        return $this->fetchAll(self::SELECT . " WHERE {$where} ORDER BY rv.created_at DESC LIMIT {$limit}", $params);
    }

    public function all(?string $status = null): array
    {
        $where = '1=1';
        if ($status === 'pending') {
            $where = 'rv.is_published = 0';
        } elseif ($status === 'published') {
            $where = 'rv.is_published = 1';
        }
        return $this->fetchAll(self::SELECT . " WHERE {$where} ORDER BY rv.created_at DESC LIMIT 200");
    }

    public function create(array $d): int
    {
        return $this->insert(
            'INSERT INTO reviews (user_id, realtor_id, author_name, author_role, rating, text) VALUES (:u, :r, :n, :ar, :rating, :t)',
            [':u' => $d['user_id'], ':r' => $d['realtor_id'], ':n' => $d['author_name'], ':ar' => $d['author_role'], ':rating' => $d['rating'], ':t' => $d['text']]
        );
    }

    public function userReviewedRealtor(int $userId, int $realtorId): bool
    {
        return (bool)$this->fetchValue('SELECT 1 FROM reviews WHERE user_id = :u AND realtor_id = :r', [':u' => $userId, ':r' => $realtorId]);
    }

    public function setPublished(int $id, bool $published): int
    {
        return $this->execute('UPDATE reviews SET is_published = :p WHERE id = :id', [':p' => (int)$published, ':id' => $id]);
    }

    public function delete(int $id): int
    {
        return $this->execute('DELETE FROM reviews WHERE id = :id', [':id' => $id]);
    }
}
