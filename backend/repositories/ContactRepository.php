<?php
declare(strict_types=1);

namespace App\Repositories;

final class ContactRepository extends BaseRepository
{
    public function create(array $d): int
    {
        return $this->insert(
            'INSERT INTO contact_messages (name, email, phone, subject, message) VALUES (:n, :e, :p, :s, :m)',
            [':n' => $d['name'], ':e' => $d['email'], ':p' => $d['phone'] ?? null, ':s' => $d['subject'] ?? null, ':m' => $d['message']]
        );
    }

    public function all(?string $status): array
    {
        $params = [];
        $where = '1=1';
        if ($status) {
            $where = 'status = :s';
            $params[':s'] = $status;
        }
        return $this->fetchAll("SELECT * FROM contact_messages WHERE {$where} ORDER BY created_at DESC LIMIT 200", $params);
    }

    public function setStatus(int $id, string $status): int
    {
        return $this->execute('UPDATE contact_messages SET status = :s WHERE id = :id', [':s' => $status, ':id' => $id]);
    }

    public function recentFromIp(string $email): int
    {
        return (int)$this->fetchValue('SELECT COUNT(*) FROM contact_messages WHERE email = :e AND created_at > NOW() - INTERVAL 10 MINUTE', [':e' => $email]);
    }
}
