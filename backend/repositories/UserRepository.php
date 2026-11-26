<?php
declare(strict_types=1);

namespace App\Repositories;

final class UserRepository extends BaseRepository
{
    private const SELECT = 'SELECT u.id, u.name, u.email, u.phone, u.avatar_url, u.status, u.last_login_at, u.created_at,
                                   r.slug AS role, r.name AS role_name
                            FROM users u JOIN roles r ON r.id = u.role_id';

    public function findById(int $id): ?array
    {
        return $this->fetchOne(self::SELECT . ' WHERE u.id = :id', [':id' => $id]);
    }

    public function findByEmailWithPassword(string $email): ?array
    {
        return $this->fetchOne(
            'SELECT u.id, u.password_hash, u.status, r.slug AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE u.email = :email',
            [':email' => $email]
        );
    }

    public function passwordHash(int $id): ?string
    {
        return $this->fetchValue('SELECT password_hash FROM users WHERE id = :id', [':id' => $id]);
    }

    public function emailExists(string $email, ?int $exceptId = null): bool
    {
        return (bool)$this->fetchValue(
            'SELECT 1 FROM users WHERE email = :email AND id <> :id',
            [':email' => $email, ':id' => $exceptId ?? 0]
        );
    }

    public function roleId(string $slug): int
    {
        return (int)$this->fetchValue('SELECT id FROM roles WHERE slug = :s', [':s' => $slug]);
    }

    public function create(string $name, string $email, ?string $phone, string $passwordHash, string $role = 'user'): int
    {
        return $this->insert(
            'INSERT INTO users (role_id, name, email, phone, password_hash) VALUES (:role, :name, :email, :phone, :hash)',
            [':role' => $this->roleId($role), ':name' => $name, ':email' => $email, ':phone' => $phone, ':hash' => $passwordHash]
        );
    }

    public function updateProfile(int $id, array $data): void
    {
        $allowed = ['name', 'email', 'phone', 'avatar_url'];
        $sets = [];
        $params = [':id' => $id];
        foreach ($allowed as $field) {
            if (array_key_exists($field, $data)) {
                $sets[] = "{$field} = :{$field}";
                $params[":{$field}"] = $data[$field];
            }
        }
        if ($sets) {
            $this->execute('UPDATE users SET ' . implode(', ', $sets) . ' WHERE id = :id', $params);
        }
    }

    public function updatePassword(int $id, string $hash): void
    {
        $this->execute('UPDATE users SET password_hash = :h WHERE id = :id', [':h' => $hash, ':id' => $id]);
    }

    public function touchLogin(int $id): void
    {
        $this->execute('UPDATE users SET last_login_at = NOW() WHERE id = :id', [':id' => $id]);
    }

    public function setStatus(int $id, string $status): void
    {
        $this->execute('UPDATE users SET status = :s WHERE id = :id', [':s' => $status, ':id' => $id]);
    }

    public function setRole(int $id, string $role): void
    {
        $this->execute('UPDATE users SET role_id = :r WHERE id = :id', [':r' => $this->roleId($role), ':id' => $id]);
    }

    public function idsByRole(string $role): array
    {
        return array_map('intval', array_column(
            $this->fetchAll('SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id WHERE r.slug = :r AND u.status = \'active\'', [':r' => $role]),
            'id'
        ));
    }

    /** @return array{items: array, total: int} */
    public function paginate(array $filters, int $page, int $perPage): array
    {
        $where = ['1=1'];
        $params = [];
        if (!empty($filters['q'])) {
            $where[] = '(u.name LIKE :q1 OR u.email LIKE :q2 OR u.phone LIKE :q3)';
            $params[':q1'] = $params[':q2'] = $params[':q3'] = $this->like($filters['q']);
        }
        if (!empty($filters['role'])) {
            $where[] = 'r.slug = :role';
            $params[':role'] = $filters['role'];
        }
        if (!empty($filters['status'])) {
            $where[] = 'u.status = :status';
            $params[':status'] = $filters['status'];
        }
        $whereSql = implode(' AND ', $where);
        $total = (int)$this->fetchValue("SELECT COUNT(*) FROM users u JOIN roles r ON r.id = u.role_id WHERE {$whereSql}", $params);
        $offset = ($page - 1) * $perPage;
        $items = $this->fetchAll(
            "SELECT u.id, u.name, u.email, u.phone, u.avatar_url, u.status, u.last_login_at, u.created_at, r.slug AS role, r.name AS role_name,
                    (SELECT COUNT(*) FROM properties p WHERE p.realtor_id = u.id) AS properties_count,
                    (SELECT COUNT(*) FROM viewing_requests v WHERE v.user_id = u.id) AS requests_count
             FROM users u JOIN roles r ON r.id = u.role_id
             WHERE {$whereSql}
             ORDER BY u.created_at DESC, u.id DESC
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );
        return ['items' => $items, 'total' => $total];
    }
}
