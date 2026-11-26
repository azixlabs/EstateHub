<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Repositories\LookupRepository;
use App\Repositories\SettingsRepository;
use App\Repositories\StatsRepository;
use App\Utils\Request;
use App\Utils\Response;

final class LookupController
{
    public static function formatDistrict(array $d): array
    {
        return [
            'id' => (int)$d['id'], 'slug' => $d['slug'], 'name' => $d['name'], 'description' => $d['description'],
            'image_url' => $d['image_url'], 'latitude' => $d['latitude'] !== null ? (float)$d['latitude'] : null,
            'longitude' => $d['longitude'] !== null ? (float)$d['longitude'] : null, 'sort_order' => (int)$d['sort_order'],
            'is_active' => (bool)$d['is_active'], 'properties_count' => (int)$d['properties_count'],
            'total_properties' => (int)$d['total_properties'],
        ];
    }

    public static function formatType(array $t): array
    {
        return [
            'id' => (int)$t['id'], 'slug' => $t['slug'], 'name' => $t['name'], 'description' => $t['description'],
            'icon' => $t['icon'], 'image_url' => $t['image_url'], 'sort_order' => (int)$t['sort_order'],
            'is_active' => (bool)$t['is_active'], 'properties_count' => (int)$t['properties_count'],
            'total_properties' => (int)$t['total_properties'],
        ];
    }

    public function districts(Request $request): void
    {
        Response::ok(array_map([self::class, 'formatDistrict'], (new LookupRepository())->districts()));
    }

    public function propertyTypes(Request $request): void
    {
        Response::ok(array_map([self::class, 'formatType'], (new LookupRepository())->propertyTypes()));
    }

    public function amenities(Request $request): void
    {
        Response::ok(array_map(fn($a) => ['id' => (int)$a['id'], 'slug' => $a['slug'], 'name' => $a['name'], 'icon' => $a['icon']], (new LookupRepository())->amenities()));
    }

    /** Публичные настройки и сводка для главной страницы. */
    public function site(Request $request): void
    {
        $settings = (new SettingsRepository())->all();
        Response::ok([
            'usd_rate' => (float)($settings['usd_rate'] ?? 87.5),
            'phone' => $settings['site_phone'] ?? null,
            'email' => $settings['site_email'] ?? null,
            'address' => $settings['site_address'] ?? null,
            'working_hours' => $settings['working_hours'] ?? null,
            'summary' => (new StatsRepository())->publicSummary(),
        ]);
    }
}
