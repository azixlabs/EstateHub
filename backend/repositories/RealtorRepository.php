<?php
declare(strict_types=1);

namespace App\Repositories;

final class RealtorRepository extends BaseRepository
{
    private const SELECT = "SELECT u.id, u.name, u.email, u.phone, u.avatar_url, u.created_at, u.status,
            rp.position, rp.bio, rp.experience_years, rp.specialization, rp.languages, rp.whatsapp, rp.telegram, rp.deals_count, rp.is_public,
            (SELECT COUNT(*) FROM properties p WHERE p.realtor_id = u.id AND p.status IN ('published','reserved')) AS active_properties,
            (SELECT ROUND(AVG(rv.rating), 1) FROM reviews rv WHERE rv.realtor_id = u.id AND rv.is_published = 1) AS rating,
            (SELECT COUNT(*) FROM reviews rv WHERE rv.realtor_id = u.id AND rv.is_published = 1) AS reviews_count
        FROM users u
        JOIN roles r ON r.id = u.role_id AND r.slug = 'realtor'
        JOIN realtor_profiles rp ON rp.user_id = u.id";

    public function listPublic(?string $q = null): array
    {
        $params = [];
        $where = "u.status = 'active' AND rp.is_public = 1";
        if ($q) {
            $where .= ' AND (u.name LIKE :q1 OR rp.specialization LIKE :q2)';
            $params[':q1'] = $params[':q2'] = $this->like($q);
        }
        return $this->fetchAll(self::SELECT . " WHERE {$where} ORDER BY rp.deals_count DESC, u.id", $params);
    }

    public function listAll(): array
    {
        return $this->fetchAll(self::SELECT . ' ORDER BY u.name');
    }

    public function findPublic(int $id): ?array
    {
        return $this->fetchOne(self::SELECT . " WHERE u.id = :id AND u.status = 'active'", [':id' => $id]);
    }

    public function find(int $id): ?array
    {
        return $this->fetchOne(self::SELECT . ' WHERE u.id = :id', [':id' => $id]);
    }

    public function ensureProfile(int $userId): void
    {
        $this->execute('INSERT IGNORE INTO realtor_profiles (user_id) VALUES (:id)', [':id' => $userId]);
    }

    public function updateProfile(int $userId, array $data): void
    {
        $this->ensureProfile($userId);
        $allowed = ['position', 'bio', 'experience_years', 'specialization', 'languages', 'whatsapp', 'telegram', 'is_public'];
        $sets = [];
        $params = [':id' => $userId];
        foreach ($allowed as $field) {
            if (array_key_exists($field, $data)) {
                $sets[] = "{$field} = :{$field}";
                $params[":{$field}"] = is_bool($data[$field]) ? (int)$data[$field] : $data[$field];
            }
        }
        if ($sets) {
            $this->execute('UPDATE realtor_profiles SET ' . implode(', ', $sets) . ' WHERE user_id = :id', $params);
        }
    }
}
