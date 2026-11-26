<?php
declare(strict_types=1);

namespace App\Models;

/** Заявка на просмотр. */
final class ViewingRequest
{
    public const STATUSES = ['new', 'in_review', 'confirmed', 'rejected', 'completed', 'cancelled'];
    /** Заявки, которые клиент может отменить. */
    public const CANCELLABLE = ['new', 'in_review', 'confirmed'];
    /** Статусы, которые выставляет риелтор. */
    public const REALTOR_STATUSES = ['in_review', 'confirmed', 'rejected', 'completed'];
    /** Активные заявки (блокируют повторную заявку на тот же объект). */
    public const ACTIVE = ['new', 'in_review', 'confirmed'];

    public const LABELS = [
        'new' => 'Новая',
        'in_review' => 'На рассмотрении',
        'confirmed' => 'Подтверждена',
        'rejected' => 'Отклонена',
        'completed' => 'Просмотр состоялся',
        'cancelled' => 'Отменена',
    ];

    public static function toArray(array $row): array
    {
        return [
            'id' => (int)$row['id'],
            'status' => $row['status'],
            'status_label' => self::LABELS[$row['status']] ?? $row['status'],
            'client_name' => $row['client_name'],
            'client_phone' => $row['client_phone'],
            'client_email' => $row['client_email'],
            'preferred_date' => $row['preferred_date'],
            'preferred_time' => substr((string)$row['preferred_time'], 0, 5),
            'scheduled_at' => $row['scheduled_at'],
            'comment' => $row['comment'],
            'realtor_comment' => $row['realtor_comment'],
            'created_at' => $row['created_at'],
            'updated_at' => $row['updated_at'],
            'user_id' => (int)$row['user_id'],
            'property' => [
                'id' => (int)$row['property_id'],
                'title' => $row['property_title'],
                'address' => $row['property_address'],
                'status' => $row['property_status'],
                'deal_type' => $row['property_deal_type'],
                'price' => (float)$row['property_price'],
                'currency' => $row['property_currency'],
                'cover_url' => $row['property_cover'],
            ],
            'realtor' => [
                'id' => (int)$row['realtor_id'],
                'name' => $row['realtor_name'],
                'phone' => $row['realtor_phone'],
                'email' => $row['realtor_email'],
                'avatar_url' => $row['realtor_avatar'],
            ],
        ];
    }
}
