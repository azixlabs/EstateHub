<?php
declare(strict_types=1);

namespace App\Models;

/** Пользователь платформы. */
final class User
{
    public const ROLES = ['admin', 'realtor', 'user'];
    public const STATUSES = ['active', 'blocked'];

    public static function toArray(array $row): array
    {
        $user = [
            'id' => (int)$row['id'],
            'name' => $row['name'],
            'email' => $row['email'],
            'phone' => $row['phone'],
            'avatar_url' => $row['avatar_url'],
            'role' => $row['role'],
            'role_name' => $row['role_name'] ?? null,
            'status' => $row['status'],
            'last_login_at' => $row['last_login_at'] ?? null,
            'created_at' => $row['created_at'],
        ];
        foreach (['properties_count', 'requests_count'] as $extra) {
            if (isset($row[$extra])) {
                $user[$extra] = (int)$row[$extra];
            }
        }
        return $user;
    }

    public static function realtorToArray(array $row, bool $withContacts = true): array
    {
        return [
            'id' => (int)$row['id'],
            'name' => $row['name'],
            'avatar_url' => $row['avatar_url'],
            'email' => $withContacts ? $row['email'] : null,
            'phone' => $withContacts ? $row['phone'] : null,
            'whatsapp' => $row['whatsapp'],
            'telegram' => $row['telegram'],
            'position' => $row['position'],
            'bio' => $row['bio'],
            'experience_years' => (int)$row['experience_years'],
            'specialization' => $row['specialization'],
            'languages' => $row['languages'],
            'deals_count' => (int)$row['deals_count'],
            'active_properties' => (int)$row['active_properties'],
            'rating' => $row['rating'] !== null ? (float)$row['rating'] : null,
            'reviews_count' => (int)$row['reviews_count'],
            'is_public' => (bool)$row['is_public'],
            'status' => $row['status'],
            'created_at' => $row['created_at'],
        ];
    }
}
