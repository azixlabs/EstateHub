<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Repositories\NotificationRepository;
use App\Utils\HttpException;
use App\Utils\Request;
use App\Utils\Response;

final class NotificationController
{
    public function index(Request $request): void
    {
        $user = $request->requireUser();
        $repo = new NotificationRepository();
        $items = array_map(fn($n) => [
            'id' => (int)$n['id'], 'type' => $n['type'], 'title' => $n['title'], 'body' => $n['body'],
            'link' => $n['link'], 'is_read' => (bool)$n['is_read'], 'created_at' => $n['created_at'],
        ], $repo->forUser((int)$user['id']));
        Response::ok($items, ['unread' => $repo->unreadCount((int)$user['id'])]);
    }

    public function read(Request $request): void
    {
        $user = $request->requireUser();
        if (!(new NotificationRepository())->markRead((int)$user['id'], $request->intParam('id'))) {
            // повторная отметка не ошибка, но чужое уведомление — 404
            throw HttpException::notFound('Уведомление не найдено');
        }
        Response::message('Отмечено как прочитанное');
    }

    public function readAll(Request $request): void
    {
        (new NotificationRepository())->markAllRead((int)$request->requireUser()['id']);
        Response::message('Все уведомления прочитаны');
    }
}
