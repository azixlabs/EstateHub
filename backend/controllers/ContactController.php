<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Repositories\ContactRepository;
use App\Repositories\NotificationRepository;
use App\Repositories\UserRepository;
use App\Utils\HttpException;
use App\Utils\Request;
use App\Utils\Response;
use App\Utils\Validator;

final class ContactController
{
    public function store(Request $request): void
    {
        $input = $request->json();
        // honeypot-поле против ботов
        if (!empty($input['website'])) {
            Response::message('Сообщение отправлено', 201);
        }
        $data = Validator::validate($input, [
            'name' => 'required|string|min:2|max:120',
            'email' => 'required|email|max:190',
            'phone' => 'nullable|phone|max:32',
            'subject' => 'nullable|string|max:190',
            'message' => 'required|text|min:10|max:3000',
        ]);
        $repo = new ContactRepository();
        if ($repo->recentFromIp($data['email']) >= 3) {
            throw new HttpException(429, 'Вы отправили слишком много сообщений. Попробуйте позже');
        }
        $repo->create($data);
        foreach ((new UserRepository())->idsByRole('admin') as $adminId) {
            (new NotificationRepository())->create($adminId, 'contact', 'Новое сообщение с сайта', "{$data['name']}: " . mb_substr($data['message'], 0, 120), '/admin/messages');
        }
        Response::message('Спасибо! Мы свяжемся с вами в ближайшее время', 201);
    }
}
