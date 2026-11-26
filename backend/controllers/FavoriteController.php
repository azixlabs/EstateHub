<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Models\Property;
use App\Repositories\FavoriteRepository;
use App\Repositories\PropertyRepository;
use App\Repositories\SettingsRepository;
use App\Utils\HttpException;
use App\Utils\Request;
use App\Utils\Response;

final class FavoriteController
{
    private function list(int $userId): array
    {
        $ids = (new FavoriteRepository())->ids($userId);
        if (!$ids) {
            return [];
        }
        $rate = (new SettingsRepository())->usdRate();
        $result = (new PropertyRepository($rate))->search(['ids' => $ids], Property::STATUSES, 1, 200);
        $order = array_flip($ids);
        $items = array_map(fn($i) => $i + ['is_favorite' => true], Property::toListItems($result['items'], $rate));
        // скрываем объявления, снятые с публикации, но оставляем проданные и сданные
        $items = array_values(array_filter($items, fn($i) => in_array($i['status'], Property::PUBLIC_STATUSES, true)));
        usort($items, fn($a, $b) => $order[$a['id']] <=> $order[$b['id']]);
        return $items;
    }

    public function index(Request $request): void
    {
        $user = $request->requireUser();
        Response::ok($this->list((int)$user['id']));
    }

    public function ids(Request $request): void
    {
        Response::ok((new FavoriteRepository())->ids((int)$request->requireUser()['id']));
    }

    public function store(Request $request): void
    {
        $user = $request->requireUser();
        $propertyId = $request->intParam('propertyId');
        $property = (new PropertyRepository())->find($propertyId);
        if (!$property || !in_array($property['status'], Property::PUBLIC_STATUSES, true)) {
            throw HttpException::notFound('Объект не найден');
        }
        (new FavoriteRepository())->add((int)$user['id'], $propertyId);
        Response::created(['property_id' => $propertyId, 'ids' => (new FavoriteRepository())->ids((int)$user['id'])]);
    }

    public function destroy(Request $request): void
    {
        $user = $request->requireUser();
        $propertyId = $request->intParam('propertyId');
        (new FavoriteRepository())->remove((int)$user['id'], $propertyId);
        Response::ok(['property_id' => $propertyId, 'ids' => (new FavoriteRepository())->ids((int)$user['id'])]);
    }

    /** Переносит избранное из localStorage в аккаунт после входа. */
    public function sync(Request $request): void
    {
        $user = $request->requireUser();
        $ids = $request->input('ids', []);
        if (!is_array($ids)) {
            throw HttpException::validation(['ids' => 'Ожидается массив идентификаторов']);
        }
        $repo = new FavoriteRepository();
        $properties = new PropertyRepository();
        foreach (array_slice(array_unique(array_map('intval', $ids)), 0, 100) as $id) {
            $property = $id > 0 ? $properties->find($id) : null;
            if ($property && in_array($property['status'], Property::PUBLIC_STATUSES, true)) {
                $repo->add((int)$user['id'], $id);
            }
        }
        Response::ok($repo->ids((int)$user['id']));
    }
}
