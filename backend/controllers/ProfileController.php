<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Models\Property;
use App\Models\User;
use App\Repositories\PropertyRepository;
use App\Repositories\RealtorRepository;
use App\Repositories\SettingsRepository;
use App\Repositories\UserRepository;
use App\Utils\HttpException;
use App\Utils\Request;
use App\Utils\Response;
use App\Utils\Validator;

final class ProfileController
{
    public function show(Request $request): void
    {
        $user = $request->requireUser();
        $data = ['user' => User::toArray($user)];
        if ($user['role'] === 'realtor') {
            $realtor = (new RealtorRepository())->find((int)$user['id']);
            $data['realtor_profile'] = $realtor ? User::realtorToArray($realtor) : null;
        }
        Response::ok($data);
    }

    public function update(Request $request): void
    {
        $user = $request->requireUser();
        $input = $request->json();
        $data = Validator::validate($input, [
            'name' => 'required|string|min:2|max:120',
            'email' => 'required|email|max:190',
            'phone' => 'nullable|phone|max:32',
            'avatar_url' => 'nullable|url|max:500',
        ]);
        $users = new UserRepository();
        if ($users->emailExists($data['email'], (int)$user['id'])) {
            throw HttpException::validation(['email' => 'Этот email уже используется']);
        }
        $users->updateProfile((int)$user['id'], $data);

        if ($user['role'] === 'realtor' && isset($input['realtor_profile']) && is_array($input['realtor_profile'])) {
            $profile = Validator::validate($input['realtor_profile'], [
                'position' => 'string|max:120',
                'bio' => 'nullable|text|max:2000',
                'experience_years' => 'int|min:0|max:60',
                'specialization' => 'nullable|string|max:190',
                'languages' => 'nullable|string|max:190',
                'whatsapp' => 'nullable|phone|max:32',
                'telegram' => 'nullable|string|max:64',
                'is_public' => 'bool',
            ]);
            (new RealtorRepository())->updateProfile((int)$user['id'], $profile);
        }
        $fresh = $users->findById((int)$user['id']);
        $response = ['user' => User::toArray($fresh)];
        if ($user['role'] === 'realtor') {
            $realtor = (new RealtorRepository())->find((int)$user['id']);
            $response['realtor_profile'] = $realtor ? User::realtorToArray($realtor) : null;
        }
        Response::ok($response);
    }

    public function changePassword(Request $request): void
    {
        $user = $request->requireUser();
        $data = Validator::validate($request->json(), [
            'current_password' => 'required|max:72',
            'new_password' => 'required|password|max:72',
        ]);
        $users = new UserRepository();
        if (!password_verify((string)$data['current_password'], (string)$users->passwordHash((int)$user['id']))) {
            throw HttpException::validation(['current_password' => 'Текущий пароль указан неверно']);
        }
        if ($data['current_password'] === $data['new_password']) {
            throw HttpException::validation(['new_password' => 'Новый пароль должен отличаться от текущего']);
        }
        $users->updatePassword((int)$user['id'], password_hash((string)$data['new_password'], PASSWORD_DEFAULT));
        Response::message('Пароль успешно изменён');
    }

    public function history(Request $request): void
    {
        $user = $request->requireUser();
        $rate = (new SettingsRepository())->usdRate();
        $rows = (new PropertyRepository($rate))->viewHistory((int)$user['id']);
        Response::ok(Property::toListItems($rows, $rate));
    }

    public function clearHistory(Request $request): void
    {
        $user = $request->requireUser();
        (new PropertyRepository())->clearViewHistory((int)$user['id']);
        Response::message('История просмотров очищена');
    }
}
