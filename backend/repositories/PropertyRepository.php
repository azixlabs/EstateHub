<?php
declare(strict_types=1);

namespace App\Repositories;

use App\Models\Property;

final class PropertyRepository extends BaseRepository
{
    private const LIST_COLUMNS = "p.id, p.realtor_id, p.title, p.deal_type, p.price, p.currency, p.address, p.latitude, p.longitude,
            p.area_total, p.area_living, p.rooms, p.floor, p.floors_total, p.year_built, p.renovation, p.furnished,
            p.status, p.is_featured, p.views_count, p.published_at, p.created_at, p.updated_at, p.moderation_comment,
            t.id AS type_id, t.name AS type_name, t.slug AS type_slug,
            d.id AS district_id, d.name AS district_name, d.slug AS district_slug,
            (SELECT i.url FROM property_images i WHERE i.property_id = p.id ORDER BY i.is_cover DESC, i.sort_order, i.id LIMIT 1) AS cover_url,
            (SELECT COUNT(*) FROM property_images i WHERE i.property_id = p.id) AS images_count";

    private const FROM = 'FROM properties p
            JOIN property_types t ON t.id = p.property_type_id
            JOIN districts d ON d.id = p.district_id';

    private const SORTS = [
        'newest' => 'COALESCE(p.published_at, p.created_at) DESC, p.id DESC',
        'price_asc' => 'price_kgs ASC, p.id',
        'price_desc' => 'price_kgs DESC, p.id',
        'popular' => 'p.views_count DESC, p.id DESC',
        'area_desc' => 'p.area_total DESC, p.id',
        'area_asc' => 'p.area_total ASC, p.id',
    ];

    public function __construct(private readonly float $usdRate = 87.5)
    {
        parent::__construct();
    }

    private function priceKgsExpr(): string
    {
        $rate = number_format($this->usdRate, 4, '.', '');
        return "(CASE WHEN p.currency = 'USD' THEN p.price * {$rate} ELSE p.price END)";
    }

    /**
     * Формирует WHERE по фильтрам каталога.
     * @return array{0:string, 1:array}
     */
    private function buildFilters(array $f, array $statuses): array
    {
        $where = [];
        $params = [];
        $where[] = 'p.status IN (' . $this->inPlaceholders($statuses, $params, 'st') . ')';

        if (!empty($f['q'])) {
            $where[] = '(p.title LIKE :q1 OR p.address LIKE :q2 OR d.name LIKE :q3)';
            $params[':q1'] = $params[':q2'] = $params[':q3'] = $this->like((string)$f['q']);
        }
        if (!empty($f['deal']) && in_array($f['deal'], ['sale', 'rent'], true)) {
            $where[] = 'p.deal_type = :deal';
            $params[':deal'] = $f['deal'];
        }
        if (!empty($f['type'])) {
            $types = array_filter(explode(',', (string)$f['type']));
            if ($types) {
                $where[] = '(t.slug IN (' . $this->inPlaceholders($types, $params, 'ts') . ') OR t.id IN (' . $this->inPlaceholders(array_map('intval', $types), $params, 'ti') . '))';
            }
        }
        if (!empty($f['district'])) {
            $districts = array_filter(explode(',', (string)$f['district']));
            if ($districts) {
                $where[] = '(d.slug IN (' . $this->inPlaceholders($districts, $params, 'ds') . ') OR d.id IN (' . $this->inPlaceholders(array_map('intval', $districts), $params, 'di') . '))';
            }
        }
        $expr = $this->priceKgsExpr();
        foreach (['price_min' => '>=', 'price_max' => '<='] as $key => $op) {
            if (isset($f[$key]) && is_numeric($f[$key])) {
                $where[] = "{$expr} {$op} :{$key}";
                $params[":{$key}"] = (float)$f[$key];
            }
        }
        if (isset($f['rooms']) && $f['rooms'] !== '') {
            $rooms = array_filter(explode(',', (string)$f['rooms']), 'strlen');
            $parts = [];
            foreach ($rooms as $i => $r) {
                if (str_ends_with($r, '+')) {
                    $parts[] = "p.rooms >= :rp{$i}";
                    $params[":rp{$i}"] = (int)$r;
                } elseif (ctype_digit($r)) {
                    $parts[] = "p.rooms = :rp{$i}";
                    $params[":rp{$i}"] = (int)$r;
                }
            }
            if ($parts) {
                $where[] = '(' . implode(' OR ', $parts) . ')';
            }
        }
        $ranges = [
            'area_min' => ['p.area_total', '>='], 'area_max' => ['p.area_total', '<='],
            'floor_min' => ['p.floor', '>='], 'floor_max' => ['p.floor', '<='],
            'year_min' => ['p.year_built', '>='], 'year_max' => ['p.year_built', '<='],
        ];
        foreach ($ranges as $key => [$col, $op]) {
            if (isset($f[$key]) && is_numeric($f[$key])) {
                $where[] = "{$col} {$op} :{$key}";
                $params[":{$key}"] = (float)$f[$key];
            }
        }
        if (!empty($f['renovation'])) {
            $list = array_intersect(explode(',', (string)$f['renovation']), Property::RENOVATIONS);
            if ($list) {
                $where[] = 'p.renovation IN (' . $this->inPlaceholders($list, $params, 'rn') . ')';
            }
        }
        if (isset($f['furnished']) && $f['furnished'] !== '') {
            $where[] = 'p.furnished = :furnished';
            $params[':furnished'] = filter_var($f['furnished'], FILTER_VALIDATE_BOOLEAN) ? 1 : 0;
        }
        if (!empty($f['realtor_id']) && ctype_digit((string)$f['realtor_id'])) {
            $where[] = 'p.realtor_id = :realtor_id';
            $params[':realtor_id'] = (int)$f['realtor_id'];
        }
        if (!empty($f['featured'])) {
            $where[] = 'p.is_featured = 1';
        }
        if (!empty($f['ids']) && is_array($f['ids'])) {
            $where[] = 'p.id IN (' . $this->inPlaceholders(array_map('intval', $f['ids']), $params, 'id') . ')';
        }
        return [implode(' AND ', $where), $params];
    }

    /** @return array{items: array, total: int} */
    public function search(array $filters, array $statuses, int $page, int $perPage, string $sort = 'newest'): array
    {
        [$where, $params] = $this->buildFilters($filters, $statuses);
        $order = self::SORTS[$sort] ?? self::SORTS['newest'];
        $total = (int)$this->fetchValue('SELECT COUNT(*) ' . self::FROM . " WHERE {$where}", $params);
        $offset = ($page - 1) * $perPage;
        $items = $this->fetchAll(
            'SELECT ' . self::LIST_COLUMNS . ', ' . $this->priceKgsExpr() . ' AS price_kgs ' . self::FROM .
            " WHERE {$where} ORDER BY {$order} LIMIT {$perPage} OFFSET {$offset}",
            $params
        );
        return ['items' => $items, 'total' => $total];
    }

    /** Точки для карты (без пагинации, ограничение 500). */
    public function mapPoints(array $filters, array $statuses): array
    {
        [$where, $params] = $this->buildFilters($filters, $statuses);
        return $this->fetchAll(
            'SELECT ' . self::LIST_COLUMNS . ', ' . $this->priceKgsExpr() . ' AS price_kgs ' . self::FROM .
            " WHERE {$where} AND p.latitude IS NOT NULL AND p.longitude IS NOT NULL ORDER BY p.id DESC LIMIT 500",
            $params
        );
    }

    public function find(int $id): ?array
    {
        $row = $this->fetchOne(
            'SELECT ' . self::LIST_COLUMNS . ', p.description, p.building_type, p.property_type_id, p.district_id AS district_ref, ' .
            $this->priceKgsExpr() . ' AS price_kgs ' . self::FROM . ' WHERE p.id = :id',
            [':id' => $id]
        );
        return $row;
    }

    public function images(int $propertyId): array
    {
        return $this->fetchAll(
            'SELECT id, url, is_cover, sort_order FROM property_images WHERE property_id = :id ORDER BY is_cover DESC, sort_order, id',
            [':id' => $propertyId]
        );
    }

    public function amenities(int $propertyId): array
    {
        return $this->fetchAll(
            'SELECT a.id, a.slug, a.name, a.icon FROM property_amenities pa JOIN amenities a ON a.id = pa.amenity_id WHERE pa.property_id = :id ORDER BY a.name',
            [':id' => $propertyId]
        );
    }

    public function similar(array $property, int $limit = 4): array
    {
        $params = [
            ':id' => $property['id'],
            ':type' => $property['type_id'],
            ':deal' => $property['deal_type'],
            ':district' => $property['district_id'],
            ':price' => (float)$property['price_kgs'],
        ];
        $expr = $this->priceKgsExpr();
        return $this->fetchAll(
            'SELECT ' . self::LIST_COLUMNS . ", {$expr} AS price_kgs " . self::FROM . "
             WHERE p.id <> :id AND p.status = 'published' AND p.property_type_id = :type AND p.deal_type = :deal
             ORDER BY (p.district_id = :district) DESC, ABS({$expr} - :price) ASC
             LIMIT {$limit}",
            $params
        );
    }

    public function isFavorite(int $propertyId, int $userId): bool
    {
        return (bool)$this->fetchValue('SELECT 1 FROM favorites WHERE property_id = :p AND user_id = :u', [':p' => $propertyId, ':u' => $userId]);
    }

    public function favoritesCount(int $propertyId): int
    {
        return (int)$this->fetchValue('SELECT COUNT(*) FROM favorites WHERE property_id = :p', [':p' => $propertyId]);
    }

    public function create(array $data): int
    {
        $cols = array_keys($data);
        $sql = sprintf(
            'INSERT INTO properties (%s) VALUES (%s)',
            implode(', ', $cols),
            implode(', ', array_map(fn($c) => ":{$c}", $cols))
        );
        return $this->insert($sql, array_combine(array_map(fn($c) => ":{$c}", $cols), array_values($data)));
    }

    public function update(int $id, array $data): void
    {
        if (!$data) {
            return;
        }
        $sets = implode(', ', array_map(fn($c) => "{$c} = :{$c}", array_keys($data)));
        $params = array_combine(array_map(fn($c) => ":{$c}", array_keys($data)), array_values($data));
        $params[':id'] = $id;
        $this->execute("UPDATE properties SET {$sets} WHERE id = :id", $params);
    }

    public function delete(int $id): void
    {
        $this->execute('DELETE FROM properties WHERE id = :id', [':id' => $id]);
    }

    /** @param array<int, array{url:string, is_cover:bool}> $images */
    public function replaceImages(int $propertyId, array $images): void
    {
        $this->execute('DELETE FROM property_images WHERE property_id = :id', [':id' => $propertyId]);
        $images = array_values($images);
        $coverIndex = 0;
        foreach ($images as $index => $image) {
            if (!empty($image['is_cover'])) {
                $coverIndex = $index;
                break;
            }
        }
        foreach ($images as $index => $image) {
            $this->execute(
                'INSERT INTO property_images (property_id, url, is_cover, sort_order) VALUES (:p, :u, :c, :s)',
                [':p' => $propertyId, ':u' => $image['url'], ':c' => (int)($index === $coverIndex), ':s' => $index]
            );
        }
    }

    public function replaceAmenities(int $propertyId, array $amenityIds): void
    {
        $this->execute('DELETE FROM property_amenities WHERE property_id = :id', [':id' => $propertyId]);
        foreach (array_unique(array_map('intval', $amenityIds)) as $amenityId) {
            $this->execute('INSERT INTO property_amenities (property_id, amenity_id) VALUES (:p, :a)', [':p' => $propertyId, ':a' => $amenityId]);
        }
    }

    /** Учитывает просмотр (не чаще раза в 30 минут для одного посетителя). */
    public function recordView(int $propertyId, ?int $userId, string $visitorHash): void
    {
        $recent = $this->fetchValue(
            'SELECT 1 FROM property_views WHERE property_id = :p AND visitor_hash = :h AND viewed_at > NOW() - INTERVAL 30 MINUTE LIMIT 1',
            [':p' => $propertyId, ':h' => $visitorHash]
        );
        if ($recent) {
            if ($userId) {
                $this->execute(
                    'UPDATE property_views SET user_id = :u WHERE property_id = :p AND visitor_hash = :h AND user_id IS NULL',
                    [':u' => $userId, ':p' => $propertyId, ':h' => $visitorHash]
                );
            }
            return;
        }
        $this->execute(
            'INSERT INTO property_views (property_id, user_id, visitor_hash) VALUES (:p, :u, :h)',
            [':p' => $propertyId, ':u' => $userId, ':h' => $visitorHash]
        );
        $this->execute('UPDATE properties SET views_count = views_count + 1 WHERE id = :id', [':id' => $propertyId]);
    }

    /** История просмотров пользователя — последние уникальные объекты. */
    public function viewHistory(int $userId, int $limit = 24): array
    {
        return $this->fetchAll(
            'SELECT ' . self::LIST_COLUMNS . ', ' . $this->priceKgsExpr() . ' AS price_kgs, h.last_viewed_at ' . self::FROM . '
             JOIN (SELECT property_id, MAX(viewed_at) AS last_viewed_at FROM property_views WHERE user_id = :u GROUP BY property_id) h ON h.property_id = p.id
             ORDER BY h.last_viewed_at DESC LIMIT ' . $limit,
            [':u' => $userId]
        );
    }

    public function clearViewHistory(int $userId): void
    {
        $this->execute('UPDATE property_views SET user_id = NULL WHERE user_id = :u', [':u' => $userId]);
    }

    /** Объявления для кабинета риелтора и админ-панели. */
    public function manageList(array $f, int $page, int $perPage): array
    {
        $where = ['1=1'];
        $params = [];
        if (!empty($f['realtor_id'])) {
            $where[] = 'p.realtor_id = :rid';
            $params[':rid'] = (int)$f['realtor_id'];
        }
        if (!empty($f['status'])) {
            $statuses = array_intersect(explode(',', (string)$f['status']), Property::STATUSES);
            if ($statuses) {
                $where[] = 'p.status IN (' . $this->inPlaceholders($statuses, $params, 's') . ')';
            }
        }
        if (!empty($f['deal']) && in_array($f['deal'], ['sale', 'rent'], true)) {
            $where[] = 'p.deal_type = :deal';
            $params[':deal'] = $f['deal'];
        }
        if (!empty($f['type']) && ctype_digit((string)$f['type'])) {
            $where[] = 'p.property_type_id = :type';
            $params[':type'] = (int)$f['type'];
        }
        if (!empty($f['q'])) {
            $where[] = '(p.title LIKE :q1 OR p.address LIKE :q2 OR p.id = :qid)';
            $params[':q1'] = $params[':q2'] = $this->like((string)$f['q']);
            $params[':qid'] = ctype_digit((string)$f['q']) ? (int)$f['q'] : 0;
        }
        $whereSql = implode(' AND ', $where);
        $total = (int)$this->fetchValue('SELECT COUNT(*) ' . self::FROM . " WHERE {$whereSql}", $params);
        $offset = ($page - 1) * $perPage;
        $items = $this->fetchAll(
            'SELECT ' . self::LIST_COLUMNS . ', ' . $this->priceKgsExpr() . " AS price_kgs,
                    u.name AS realtor_name,
                    (SELECT COUNT(*) FROM viewing_requests v WHERE v.property_id = p.id) AS requests_count,
                    (SELECT COUNT(*) FROM favorites fv WHERE fv.property_id = p.id) AS favorites_count
             " . self::FROM . " JOIN users u ON u.id = p.realtor_id
             WHERE {$whereSql}
             ORDER BY p.updated_at DESC, p.id DESC LIMIT {$perPage} OFFSET {$offset}",
            $params
        );
        return ['items' => $items, 'total' => $total];
    }
}
