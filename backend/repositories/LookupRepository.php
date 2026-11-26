<?php
declare(strict_types=1);

namespace App\Repositories;

/** Справочники: районы, категории, удобства. */
final class LookupRepository extends BaseRepository
{
    private const PUBLIC_STATUSES = "'published','reserved'";

    public function districts(bool $onlyActive = true): array
    {
        $where = $onlyActive ? 'WHERE d.is_active = 1' : '';
        return $this->fetchAll(
            "SELECT d.*, (SELECT COUNT(*) FROM properties p WHERE p.district_id = d.id AND p.status IN (" . self::PUBLIC_STATUSES . ")) AS properties_count,
                    (SELECT COUNT(*) FROM properties p WHERE p.district_id = d.id) AS total_properties
             FROM districts d {$where} ORDER BY d.sort_order, d.name"
        );
    }

    public function propertyTypes(bool $onlyActive = true): array
    {
        $where = $onlyActive ? 'WHERE t.is_active = 1' : '';
        return $this->fetchAll(
            "SELECT t.*, (SELECT COUNT(*) FROM properties p WHERE p.property_type_id = t.id AND p.status IN (" . self::PUBLIC_STATUSES . ")) AS properties_count,
                    (SELECT COUNT(*) FROM properties p WHERE p.property_type_id = t.id) AS total_properties
             FROM property_types t {$where} ORDER BY t.sort_order, t.name"
        );
    }

    public function amenities(): array
    {
        return $this->fetchAll('SELECT id, slug, name, icon FROM amenities ORDER BY name');
    }

    public function amenityIdsExist(array $ids): bool
    {
        if (!$ids) {
            return true;
        }
        $params = [];
        $in = $this->inPlaceholders($ids, $params, 'a');
        return (int)$this->fetchValue("SELECT COUNT(*) FROM amenities WHERE id IN ({$in})", $params) === count(array_unique($ids));
    }

    public function typeExists(int $id): bool
    {
        return (bool)$this->fetchValue('SELECT 1 FROM property_types WHERE id = :id AND is_active = 1', [':id' => $id]);
    }

    public function districtExists(int $id): bool
    {
        return (bool)$this->fetchValue('SELECT 1 FROM districts WHERE id = :id AND is_active = 1', [':id' => $id]);
    }

    // ---- CRUD для администратора (таблицы districts / property_types)

    private function table(string $entity): string
    {
        return $entity === 'district' ? 'districts' : 'property_types';
    }

    public function find(string $entity, int $id): ?array
    {
        return $this->fetchOne("SELECT * FROM {$this->table($entity)} WHERE id = :id", [':id' => $id]);
    }

    public function slugExists(string $entity, string $slug, int $exceptId = 0): bool
    {
        return (bool)$this->fetchValue("SELECT 1 FROM {$this->table($entity)} WHERE slug = :s AND id <> :id", [':s' => $slug, ':id' => $exceptId]);
    }

    public function nameExists(string $entity, string $name, int $exceptId = 0): bool
    {
        return (bool)$this->fetchValue("SELECT 1 FROM {$this->table($entity)} WHERE name = :n AND id <> :id", [':n' => $name, ':id' => $exceptId]);
    }

    public function create(string $entity, array $data): int
    {
        $cols = array_keys($data);
        $sql = sprintf(
            'INSERT INTO %s (%s) VALUES (%s)',
            $this->table($entity),
            implode(', ', $cols),
            implode(', ', array_map(fn($c) => ":{$c}", $cols))
        );
        return $this->insert($sql, array_combine(array_map(fn($c) => ":{$c}", $cols), array_values($data)));
    }

    public function update(string $entity, int $id, array $data): void
    {
        if (!$data) {
            return;
        }
        $sets = implode(', ', array_map(fn($c) => "{$c} = :{$c}", array_keys($data)));
        $params = array_combine(array_map(fn($c) => ":{$c}", array_keys($data)), array_values($data));
        $params[':id'] = $id;
        $this->execute("UPDATE {$this->table($entity)} SET {$sets} WHERE id = :id", $params);
    }

    public function usageCount(string $entity, int $id): int
    {
        $col = $entity === 'district' ? 'district_id' : 'property_type_id';
        return (int)$this->fetchValue("SELECT COUNT(*) FROM properties WHERE {$col} = :id", [':id' => $id]);
    }

    public function delete(string $entity, int $id): void
    {
        $this->execute("DELETE FROM {$this->table($entity)} WHERE id = :id", [':id' => $id]);
    }
}
