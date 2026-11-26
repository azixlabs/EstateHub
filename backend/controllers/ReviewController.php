<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Repositories\RealtorRepository;
use App\Repositories\ReviewRepository;
use App\Repositories\ViewingRequestRepository;
use App\Utils\HttpException;
use App\Utils\Request;
use App\Utils\Response;
use App\Utils\Validator;

final class ReviewController
{
    public static function format(array $r): array
    {
        return [
            'id' => (int)$r['id'],
            'author_name' => $r['author_name'],
            'author_role' => $r['author_role'],
            'rating' => (int)$r['rating'],
            'text' => $r['text'],
            'is_demo' => (bool)$r['is_demo'],
            'is_published' => (bool)$r['is_published'],
            'created_at' => $r['created_at'],
            'realtor' => $r['realtor_id'] ? ['id' => (int)$r['realtor_id'], 'name' => $r['realtor_name'], 'avatar_url' => $r['realtor_avatar']] : null,
        ];
    }

    public function index(Request $request): void
    {
        Response::ok(array_map([self::class, 'format'], (new ReviewRepository())->published(null, 12)));
    }

    /** Отзыв может оставить клиент, у которого состоялся просмотр с этим риелтором. */
    public function store(Request $request): void
    {
        $user = $request->requireUser();
        $data = Validator::validate($request->json(), [
            'realtor_id' => 'required|int|min:1',
            'rating' => 'required|int|min:1|max:5',
            'text' => 'required|text|min:10|max:1500',
        ]);
        if (!(new RealtorRepository())->find($data['realtor_id'])) {
            throw HttpException::notFound('Риелтор не найден');
        }
        $completed = (new ViewingRequestRepository())->paginate([
            'user_id' => (int)$user['id'], 'status' => 'completed',
        ], 1, 100)['items'];
        $hasDeal = (bool)array_filter($completed, fn($r) => (int)$r['realtor_id'] === $data['realtor_id']);
        if (!$hasDeal) {
            throw HttpException::forbidden('Оставить отзыв можно после состоявшегося просмотра с этим риелтором');
        }
        $reviews = new ReviewRepository();
        if ($reviews->userReviewedRealtor((int)$user['id'], $data['realtor_id'])) {
            throw HttpException::conflict('Вы уже оставили отзыв об этом риелторе');
        }
        $reviews->create([
            'user_id' => (int)$user['id'], 'realtor_id' => $data['realtor_id'], 'author_name' => $user['name'],
            'author_role' => 'Клиент EstateHub', 'rating' => $data['rating'], 'text' => $data['text'],
        ]);
        Response::message('Спасибо! Отзыв будет опубликован после проверки', 201);
    }
}
