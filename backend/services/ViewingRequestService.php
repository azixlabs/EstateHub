<?php
declare(strict_types=1);

namespace App\Services;

use App\Models\Property;
use App\Models\ViewingRequest;
use App\Repositories\NotificationRepository;
use App\Repositories\PropertyRepository;
use App\Repositories\ViewingRequestRepository;
use App\Utils\HttpException;
use App\Utils\Validator;
use DateTimeImmutable;

/** Заявки на просмотр: создание, смена статусов, отмена, права доступа. */
final class ViewingRequestService
{
    private const OPEN_HOUR = '08:00';
    private const CLOSE_HOUR = '21:00';
    private const MAX_DAYS_AHEAD = 90;

    private ViewingRequestRepository $requests;
    private NotificationRepository $notifications;

    public function __construct()
    {
        $this->requests = new ViewingRequestRepository();
        $this->notifications = new NotificationRepository();
    }

    /** Проверка даты/времени: не в прошлом, рабочие часы, горизонт планирования. */
    private function assertSlot(string $date, string $time, string $field = 'preferred_date'): void
    {
        $slot = new DateTimeImmutable("{$date} {$time}");
        $now = new DateTimeImmutable();
        if ($slot <= $now) {
            throw HttpException::validation([$field => 'Нельзя выбрать прошедшую дату или время']);
        }
        if ($slot > $now->modify('+' . self::MAX_DAYS_AHEAD . ' days')) {
            throw HttpException::validation([$field => 'Запись доступна не более чем на ' . self::MAX_DAYS_AHEAD . ' дней вперёд']);
        }
        if ($time < self::OPEN_HOUR || $time > self::CLOSE_HOUR) {
            $timeField = str_replace('date', 'time', $field);
            throw HttpException::validation([$timeField => 'Просмотры проводятся с ' . self::OPEN_HOUR . ' до ' . self::CLOSE_HOUR]);
        }
    }

    public function find(int $id, array $user): array
    {
        $row = $this->requests->find($id);
        if (!$row) {
            throw HttpException::notFound('Заявка не найдена');
        }
        $allowed = $user['role'] === 'admin'
            || (int)$row['user_id'] === (int)$user['id']
            || (int)$row['realtor_id'] === (int)$user['id'];
        if (!$allowed) {
            throw HttpException::forbidden('Нет доступа к этой заявке');
        }
        return $row;
    }

    public function create(array $user, array $input): array
    {
        $data = Validator::validate($input, [
            'property_id' => 'required|int|min:1',
            'client_name' => 'required|string|min:2|max:120',
            'client_phone' => 'required|phone|max:32',
            'client_email' => 'required|email|max:190',
            'preferred_date' => 'required|date',
            'preferred_time' => 'required|time',
            'comment' => 'nullable|text|max:1000',
        ]);
        $property = (new PropertyRepository())->find($data['property_id']);
        if (!$property || !in_array($property['status'], Property::PUBLIC_STATUSES, true)) {
            throw HttpException::notFound('Объект не найден');
        }
        if (!in_array($property['status'], Property::BOOKABLE_STATUSES, true)) {
            throw HttpException::conflict('Объект недоступен для записи на просмотр: он забронирован, продан или сдан');
        }
        if ((int)$property['realtor_id'] === (int)$user['id']) {
            throw HttpException::conflict('Нельзя записаться на просмотр собственного объекта');
        }
        $this->assertSlot($data['preferred_date'], $data['preferred_time']);
        if ($this->requests->hasActive((int)$user['id'], (int)$property['id'])) {
            throw HttpException::conflict('У вас уже есть активная заявка на этот объект');
        }
        $id = $this->requests->create($data + ['user_id' => (int)$user['id'], 'realtor_id' => (int)$property['realtor_id']]);
        $this->notifications->create(
            (int)$property['realtor_id'],
            'new_request',
            'Новая заявка на просмотр',
            "{$data['client_name']} хочет посмотреть «{$property['title']}» " . date('d.m.Y', strtotime($data['preferred_date'])) . " в {$data['preferred_time']}.",
            '/realtor/requests'
        );
        return ViewingRequest::toArray($this->requests->find($id));
    }

    public function updateStatus(array $user, int $id, array $input): array
    {
        $row = $this->find($id, $user);
        if ($user['role'] !== 'admin' && (int)$row['realtor_id'] !== (int)$user['id']) {
            throw HttpException::forbidden('Изменять статус заявки может только ответственный риелтор');
        }
        $data = Validator::validate($input, [
            'status' => 'required|in:' . implode(',', ViewingRequest::REALTOR_STATUSES),
            'scheduled_date' => 'date',
            'scheduled_time' => 'time',
            'realtor_comment' => 'nullable|text|max:1000',
        ]);
        $transitions = [
            'new' => ['in_review', 'confirmed', 'rejected'],
            'in_review' => ['in_review', 'confirmed', 'rejected'],
            'confirmed' => ['confirmed', 'rejected', 'completed'],
        ];
        if (!in_array($data['status'], $transitions[$row['status']] ?? [], true)) {
            throw HttpException::conflict('Заявка в статусе «' . ViewingRequest::LABELS[$row['status']] . '» не может быть переведена в «' . ViewingRequest::LABELS[$data['status']] . '»');
        }
        $columns = ['status' => $data['status']];
        if (array_key_exists('realtor_comment', $data)) {
            $columns['realtor_comment'] = $data['realtor_comment'];
        }
        if ($data['status'] === 'confirmed') {
            $date = $data['scheduled_date'] ?? ($row['scheduled_at'] ? substr($row['scheduled_at'], 0, 10) : $row['preferred_date']);
            $time = $data['scheduled_time'] ?? ($row['scheduled_at'] ? substr($row['scheduled_at'], 11, 5) : substr($row['preferred_time'], 0, 5));
            $this->assertSlot($date, $time, 'scheduled_date');
            $columns['scheduled_at'] = "{$date} {$time}:00";
        }
        if ($data['status'] === 'completed' && $row['scheduled_at'] && strtotime($row['scheduled_at']) > time() + 3600) {
            throw HttpException::conflict('Отметить просмотр состоявшимся можно только после назначенного времени');
        }
        $this->requests->update($id, $columns);

        $messages = [
            'in_review' => ['Заявка на рассмотрении', 'Риелтор рассматривает вашу заявку'],
            'confirmed' => ['Просмотр подтверждён', 'Просмотр назначен на ' . (isset($columns['scheduled_at']) ? date('d.m.Y в H:i', strtotime($columns['scheduled_at'])) : '')],
            'rejected' => ['Заявка отклонена', 'Риелтор отклонил заявку'],
            'completed' => ['Просмотр состоялся', 'Спасибо, что воспользовались EstateHub'],
        ];
        [$title, $body] = $messages[$data['status']];
        $this->notifications->create((int)$row['user_id'], 'request_status', $title, "{$body}: «{$row['property_title']}».", '/account/requests');
        return ViewingRequest::toArray($this->requests->find($id));
    }

    public function cancel(array $user, int $id): array
    {
        $row = $this->find($id, $user);
        if ((int)$row['user_id'] !== (int)$user['id'] && $user['role'] !== 'admin') {
            throw HttpException::forbidden('Отменить заявку может только её автор');
        }
        if (!in_array($row['status'], ViewingRequest::CANCELLABLE, true)) {
            throw HttpException::conflict('Эту заявку уже нельзя отменить');
        }
        $this->requests->update($id, ['status' => 'cancelled']);
        $this->notifications->create(
            (int)$row['realtor_id'],
            'request_cancelled',
            'Клиент отменил заявку',
            "{$row['client_name']} отменил(а) просмотр «{$row['property_title']}».",
            '/realtor/requests'
        );
        return ViewingRequest::toArray($this->requests->find($id));
    }
}
