<?php
declare(strict_types=1);

namespace App\Models;

/** Объект недвижимости: справочники значений и преобразование в JSON. */
final class Property
{
    public const STATUSES = ['draft', 'moderation', 'published', 'reserved', 'sold', 'rented', 'rejected', 'archived'];
    /** Статусы, видимые в публичном каталоге. */
    public const PUBLIC_STATUSES = ['published', 'reserved', 'sold', 'rented'];
    /** Статусы, при которых можно записаться на просмотр. */
    public const BOOKABLE_STATUSES = ['published'];
    public const RENOVATIONS = ['none', 'rough', 'cosmetic', 'euro', 'designer'];
    public const BUILDING_TYPES = ['monolith', 'brick', 'panel', 'block', 'wood', 'other'];
    public const DEAL_TYPES = ['sale', 'rent'];
    public const CURRENCIES = ['KGS', 'USD'];
    /** Статусы, которые риелтор может выставить самостоятельно. */
    public const REALTOR_STATUSES = ['draft', 'moderation', 'reserved', 'sold', 'rented', 'archived', 'published'];

    public static function toListItem(array $row, float $usdRate): array
    {
        $price = (float)$row['price'];
        $priceKgs = $row['currency'] === 'USD' ? $price * $usdRate : $price;
        $item = [
            'id' => (int)$row['id'],
            'title' => $row['title'],
            'deal_type' => $row['deal_type'],
            'price' => $price,
            'currency' => $row['currency'],
            'price_kgs' => round($priceKgs),
            'price_usd' => round($priceKgs / $usdRate),
            'address' => $row['address'],
            'latitude' => $row['latitude'] !== null ? (float)$row['latitude'] : null,
            'longitude' => $row['longitude'] !== null ? (float)$row['longitude'] : null,
            'area_total' => (float)$row['area_total'],
            'area_living' => isset($row['area_living']) ? (float)$row['area_living'] : null,
            'rooms' => $row['rooms'] !== null ? (int)$row['rooms'] : null,
            'floor' => $row['floor'] !== null ? (int)$row['floor'] : null,
            'floors_total' => $row['floors_total'] !== null ? (int)$row['floors_total'] : null,
            'year_built' => $row['year_built'] !== null ? (int)$row['year_built'] : null,
            'renovation' => $row['renovation'],
            'furnished' => (bool)$row['furnished'],
            'status' => $row['status'],
            'is_featured' => (bool)$row['is_featured'],
            'views_count' => (int)$row['views_count'],
            'cover_url' => $row['cover_url'],
            'images_count' => (int)($row['images_count'] ?? 0),
            'type' => ['id' => (int)$row['type_id'], 'name' => $row['type_name'], 'slug' => $row['type_slug']],
            'district' => ['id' => (int)$row['district_id'], 'name' => $row['district_name'], 'slug' => $row['district_slug']],
            'realtor_id' => (int)$row['realtor_id'],
            'published_at' => $row['published_at'],
            'created_at' => $row['created_at'],
            'updated_at' => $row['updated_at'],
        ];
        foreach (['realtor_name', 'requests_count', 'favorites_count', 'moderation_comment', 'last_viewed_at'] as $extra) {
            if (array_key_exists($extra, $row)) {
                $item[$extra] = is_numeric($row[$extra]) && $extra !== 'realtor_name' ? (int)$row[$extra] : $row[$extra];
            }
        }
        if (array_key_exists('is_favorite', $row)) {
            $item['is_favorite'] = (bool)$row['is_favorite'];
        }
        return $item;
    }

    public static function toListItems(array $rows, float $usdRate): array
    {
        return array_map(fn($r) => self::toListItem($r, $usdRate), $rows);
    }
}
