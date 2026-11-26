<?php
declare(strict_types=1);

namespace App\Repositories;

/** Агрегированная статистика для кабинета риелтора и панели администратора. */
final class StatsRepository extends BaseRepository
{
    /** Заполняет пропущенные дни нулями. */
    private function fillDays(array $rows, int $days, array $fields): array
    {
        $map = [];
        foreach ($rows as $row) {
            $map[$row['day']] = $row;
        }
        $result = [];
        for ($i = $days - 1; $i >= 0; $i--) {
            $day = date('Y-m-d', strtotime("-{$i} day"));
            $item = ['date' => $day];
            foreach ($fields as $field) {
                $item[$field] = (int)($map[$day][$field] ?? 0);
            }
            $result[] = $item;
        }
        return $result;
    }

    private function mergeDaily(array $a, array $b): array
    {
        foreach ($a as $i => $row) {
            $a[$i] = array_merge($row, $b[$i] ?? []);
        }
        return $a;
    }

    public function realtor(int $realtorId): array
    {
        $p = [':r' => $realtorId];
        $totals = $this->fetchOne(
            "SELECT COUNT(*) AS properties_total,
                    SUM(status IN ('published','reserved')) AS properties_active,
                    SUM(status = 'moderation') AS properties_moderation,
                    SUM(status IN ('sold','rented')) AS properties_closed,
                    COALESCE(SUM(views_count), 0) AS views_total
             FROM properties WHERE realtor_id = :r",
            $p
        ) ?? [];
        $requests = $this->fetchOne(
            "SELECT COUNT(*) AS requests_total,
                    SUM(status = 'new') AS requests_new,
                    SUM(status = 'in_review') AS requests_in_review,
                    SUM(status = 'confirmed') AS requests_confirmed,
                    SUM(status = 'completed') AS requests_completed
             FROM viewing_requests WHERE realtor_id = :r",
            $p
        ) ?? [];
        $views30 = (int)$this->fetchValue(
            'SELECT COUNT(*) FROM property_views v JOIN properties pr ON pr.id = v.property_id WHERE pr.realtor_id = :r AND v.viewed_at >= NOW() - INTERVAL 30 DAY',
            $p
        );
        $favorites = (int)$this->fetchValue(
            'SELECT COUNT(*) FROM favorites f JOIN properties pr ON pr.id = f.property_id WHERE pr.realtor_id = :r',
            $p
        );

        $viewsDaily = $this->fillDays($this->fetchAll(
            'SELECT DATE(v.viewed_at) AS day, COUNT(*) AS views FROM property_views v JOIN properties pr ON pr.id = v.property_id
             WHERE pr.realtor_id = :r AND v.viewed_at >= CURDATE() - INTERVAL 29 DAY GROUP BY DATE(v.viewed_at)',
            $p
        ), 30, ['views']);
        $requestsDaily = $this->fillDays($this->fetchAll(
            'SELECT DATE(created_at) AS day, COUNT(*) AS requests FROM viewing_requests
             WHERE realtor_id = :r AND created_at >= CURDATE() - INTERVAL 29 DAY GROUP BY DATE(created_at)',
            $p
        ), 30, ['requests']);

        $statusBreakdown = $this->fetchAll('SELECT status, COUNT(*) AS count FROM properties WHERE realtor_id = :r GROUP BY status ORDER BY count DESC', $p);
        $topProperties = $this->fetchAll(
            "SELECT pr.id, pr.title, pr.views_count,
                    (SELECT COUNT(*) FROM viewing_requests v WHERE v.property_id = pr.id) AS requests,
                    (SELECT COUNT(*) FROM favorites f WHERE f.property_id = pr.id) AS favorites
             FROM properties pr WHERE pr.realtor_id = :r ORDER BY pr.views_count DESC LIMIT 6",
            $p
        );

        return [
            'totals' => array_map('intval', array_merge($totals, $requests, ['views_30d' => $views30, 'favorites_total' => $favorites])),
            'activity' => $this->mergeDaily($viewsDaily, $requestsDaily),
            'status_breakdown' => array_map(fn($r) => ['status' => $r['status'], 'count' => (int)$r['count']], $statusBreakdown),
            'top_properties' => array_map(fn($r) => [
                'id' => (int)$r['id'], 'title' => $r['title'], 'views' => (int)$r['views_count'],
                'requests' => (int)$r['requests'], 'favorites' => (int)$r['favorites'],
            ], $topProperties),
        ];
    }

    public function admin(): array
    {
        $users = $this->fetchOne(
            "SELECT COUNT(*) AS users_total,
                    SUM(r.slug = 'realtor') AS realtors_total,
                    SUM(r.slug = 'user') AS visitors_total,
                    SUM(u.status = 'blocked') AS blocked_total,
                    SUM(u.created_at >= NOW() - INTERVAL 30 DAY) AS new_users_30d
             FROM users u JOIN roles r ON r.id = u.role_id"
        ) ?? [];
        $properties = $this->fetchOne(
            "SELECT COUNT(*) AS properties_total,
                    SUM(status IN ('published','reserved')) AS properties_active,
                    SUM(status = 'moderation') AS properties_moderation,
                    SUM(status = 'sold') AS properties_sold,
                    SUM(status = 'rented') AS properties_rented,
                    COALESCE(SUM(views_count), 0) AS views_total
             FROM properties"
        ) ?? [];
        $requests = $this->fetchOne(
            "SELECT COUNT(*) AS requests_total,
                    SUM(status = 'new') AS requests_new,
                    SUM(status = 'confirmed') AS requests_confirmed,
                    SUM(status = 'completed') AS requests_completed
             FROM viewing_requests"
        ) ?? [];
        $contacts = (int)$this->fetchValue("SELECT COUNT(*) FROM contact_messages WHERE status = 'new'");

        // Регистрации по месяцам за последние 6 месяцев
        $rows = $this->fetchAll(
            "SELECT DATE_FORMAT(u.created_at, '%Y-%m') AS month,
                    SUM(r.slug = 'user') AS visitors, SUM(r.slug = 'realtor') AS realtors, COUNT(*) AS total
             FROM users u JOIN roles r ON r.id = u.role_id
             WHERE u.created_at >= DATE_FORMAT(CURDATE() - INTERVAL 5 MONTH, '%Y-%m-01')
             GROUP BY month ORDER BY month"
        );
        $map = array_column($rows, null, 'month');
        $registrations = [];
        for ($i = 5; $i >= 0; $i--) {
            $month = date('Y-m', strtotime("first day of -{$i} month"));
            $registrations[] = [
                'month' => $month,
                'visitors' => (int)($map[$month]['visitors'] ?? 0),
                'realtors' => (int)($map[$month]['realtors'] ?? 0),
                'total' => (int)($map[$month]['total'] ?? 0),
            ];
        }

        $categories = $this->fetchAll(
            "SELECT t.name, t.slug, COUNT(p.id) AS properties, COALESCE(SUM(p.views_count), 0) AS views
             FROM property_types t LEFT JOIN properties p ON p.property_type_id = t.id
             GROUP BY t.id, t.name, t.slug ORDER BY views DESC"
        );
        $districts = $this->fetchAll(
            "SELECT d.name, d.slug, COUNT(p.id) AS properties, COALESCE(SUM(p.views_count), 0) AS views,
                    (SELECT COUNT(*) FROM viewing_requests v JOIN properties p2 ON p2.id = v.property_id WHERE p2.district_id = d.id) AS requests
             FROM districts d LEFT JOIN properties p ON p.district_id = d.id
             GROUP BY d.id, d.name, d.slug ORDER BY views DESC"
        );
        $requestStatuses = $this->fetchAll('SELECT status, COUNT(*) AS count FROM viewing_requests GROUP BY status');
        $propertyStatuses = $this->fetchAll('SELECT status, COUNT(*) AS count FROM properties GROUP BY status');
        $dealSplit = $this->fetchAll("SELECT deal_type, COUNT(*) AS count FROM properties WHERE status IN ('published','reserved') GROUP BY deal_type");

        $requestsDaily = $this->fillDays($this->fetchAll(
            'SELECT DATE(created_at) AS day, COUNT(*) AS requests FROM viewing_requests WHERE created_at >= CURDATE() - INTERVAL 29 DAY GROUP BY DATE(created_at)'
        ), 30, ['requests']);
        $viewsDaily = $this->fillDays($this->fetchAll(
            'SELECT DATE(viewed_at) AS day, COUNT(*) AS views FROM property_views WHERE viewed_at >= CURDATE() - INTERVAL 29 DAY GROUP BY DATE(viewed_at)'
        ), 30, ['views']);

        $toInt = fn(array $rows, array $fields) => array_map(function ($r) use ($fields) {
            foreach ($fields as $f) {
                $r[$f] = (int)$r[$f];
            }
            return $r;
        }, $rows);

        return [
            'totals' => array_map('intval', array_merge($users, $properties, $requests, ['contacts_new' => $contacts])),
            'registrations' => $registrations,
            'categories' => $toInt($categories, ['properties', 'views']),
            'districts' => $toInt($districts, ['properties', 'views', 'requests']),
            'request_statuses' => $toInt($requestStatuses, ['count']),
            'property_statuses' => $toInt($propertyStatuses, ['count']),
            'deal_split' => $toInt($dealSplit, ['count']),
            'activity' => $this->mergeDaily($viewsDaily, $requestsDaily),
        ];
    }

    /** Агрегаты для главной страницы. */
    public function publicSummary(): array
    {
        $row = $this->fetchOne(
            "SELECT (SELECT COUNT(*) FROM properties WHERE status IN ('published','reserved')) AS active_properties,
                    (SELECT COUNT(*) FROM properties WHERE status IN ('sold','rented')) AS closed_deals,
                    (SELECT COUNT(*) FROM users u JOIN roles r ON r.id = u.role_id WHERE r.slug = 'realtor' AND u.status = 'active') AS realtors,
                    (SELECT COALESCE(SUM(deals_count), 0) FROM realtor_profiles) AS total_deals,
                    (SELECT COUNT(*) FROM districts WHERE is_active = 1) AS districts"
        ) ?? [];
        return array_map('intval', $row);
    }
}
