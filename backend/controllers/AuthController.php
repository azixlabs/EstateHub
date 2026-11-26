<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Models\User;
use App\Services\AuthService;
use App\Utils\Request;
use App\Utils\Response;
use App\Utils\Validator;

final class AuthController
{
    public function register(Request $request): void
    {
        $data = Validator::validate($request->json(), [
            'name' => 'required|string|min:2|max:120',
            'email' => 'required|email|max:190',
            'phone' => 'nullable|phone|max:32',
            'password' => 'required|password|max:72',
        ]);
        $service = new AuthService();
        $user = $service->register($data);
        Response::created($service->startSession($user));
    }

    public function login(Request $request): void
    {
        $data = Validator::validate($request->json(), [
            'email' => 'required|email|max:190',
            'password' => 'required|max:72',
        ]);
        $service = new AuthService();
        $user = $service->login($data['email'], (string)$data['password'], $request->ip());
        Response::ok($service->startSession($user));
    }

    public function logout(Request $request): void
    {
        (new AuthService())->endSession();
        Response::message('Вы вышли из аккаунта');
    }

    public function me(Request $request): void
    {
        $user = $request->user();
        if (!$user) {
            Response::ok(['user' => null, 'csrf_token' => null]);
        }
        Response::ok(['user' => User::toArray($user), 'csrf_token' => $request->isCookieAuth() ? ($request->claims()['csrf'] ?? null) : null]);
    }
}
