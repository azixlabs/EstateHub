<?php
declare(strict_types=1);

namespace App\Repositories;

final class ViewingRequestRepository extends BaseRepository
{
    private const SELECT = "SELECT v.*, p.title AS property_title, p.address AS property_address, p.status AS property_status,
            p.deal_type AS property_deal_type, p.price AS property_price, p.currency AS property_currency,
            (SELECT i.url FROM property_images i WHERE i.property_id = p.id ORDER BY i.is_cover DESC, i.sort_order LIMIT 1) AS property_cover,
            ru.name AS realtor_name, ru.phone AS realtor_phone, ru.email AS realtor_email, ru.avatar_url AS realtor_avatar
        FROM viewing_requests v
        JOIN properties p ON p.id = v.property_id
        JOIN users ru ON ru.id = v.realtor_id";

    public function find(int $id): ?array
    {
        return $this->fetchOne(self::SELECT . ' WHERE v.id = :id', [':id' => $id]);
    }

    /** @return array{items: array, total: int} */
    public function paginate(array $f, int $page, int $perPage): array
    {
        $where = ['1=1'];
        $params = [];
        if (!empty($f['user_id'])) {
            $where[] = 'v.user_id = :uid';
            $params[':uid'] = (int)$f['user_id'];
        }
        if (!empty($f['realtor_id'])) {
            $where[] = 'v.realtor_id = :rid';
            $params[':rid'] = (int)$f['realtor_id'];
        }
        if (!empty($f['status'])) {
            $statuses = array_filter(explode(',', (string)$f['status']));
            $where[] = 'v.status IN (' . $this->inPlaceholders($statuses, $params, 's') . ')';
        }
        if (!empty($f['property_id'])) {
            $where[] = 'v.property_id = :pid';
            $params[':pid'] = (int)$f['property_id'];
        }
        if (!empty($f['q'])) {
            $where[] = '(v.client_name LIKE :q1 OR v.client_phone LIKE :q2 OR p.title LIKE :q3)';
            $params[':q1'] = $params[':q2'] = $params[':q3'] = $this->like((string)$f['q']);
        }
        if (!empty($f['from'])) {
            $where[] = 'COALESCE(DATE(v.scheduled_at), v.preferred_date) >= :from';
            $params[':from'] = $f['from'];
        }
        if (!empty($f['to'])) {
            $where[] = 'COALESCE(DATE(v.scheduled_at), v.preferred_date) <= :to';
            $params[':to'] = $f['to'];
        }
        $whereSql = implode(' AND ', $where);
        $total = (int)$this->fetchValue("SELECT COUNT(*) FROM viewing_requests v JOIN properties p ON p.id = v.property_id WHERE {$whereSql}", $params);
        $offset = ($page - 1) * $perPage;
        $order = ($f['order'] ?? '') === 'schedule'
            ? 'COALESCE(v.scheduled_at, TIMESTAMP(v.preferred_date, v.preferred_time)) ASC'
            : 'v.created_at DESC, v.id DESC';
        $items = $this->fetchAll(self::SELECT . " WHERE {$whereSql} ORDER BY {$order} LIMIT {$perPage} OFFSET {$offset}", $params);
        return ['items' => $items, 'total' => $total];
    }

    public function hasActive(int $userId, int $propertyId): bool
    {
        return (bool)$this->fetchValue(
            "SELECT 1 FROM viewing_requests WHERE user_id = :u AND property_id = :p AND status IN ('new','in_review','confirmed')",
            [':u' => $userId, ':p' => $propertyId]
        );
    }

    public function create(array $data): int
    {
        return $this->insert(
            'INSERT INTO viewing_requests (property_id, user_id, realtor_id, client_name, client_phone, client_email, preferred_date, preferred_time, comment)
             VALUES (:property_id, :user_id, :realtor_id, :client_name, :client_phone, :client_email, :preferred_date, :preferred_time, :comment)',
            [
                ':property_id' => $data['property_id'], ':user_id' => $data['user_id'], ':realtor_id' => $data['realtor_id'],
                ':client_name' => $data['client_name'], ':client_phone' => $data['client_phone'], ':client_email' => $data['client_email'],
                ':preferred_date' => $data['preferred_date'], ':preferred_time' => $data['preferred_time'], ':comment' => $data['comment'] ?? null,
            ]
        );
    }

    public function update(int $id, array $data): void
    {
        $sets = implode(', ', array_map(fn($c) => "{$c} = :{$c}", array_keys($data)));
        $params = array_combine(array_map(fn($c) => ":{$c}", array_keys($data)), array_values($data));
        $params[':id'] = $id;
        $this->execute("UPDATE viewing_requests SET {$sets} WHERE id = :id", $params);
    }
}
