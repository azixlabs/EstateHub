<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Models\Property;
use App\Repositories\FavoriteRepository;
use App\Services\PropertyService;
use App\Utils\HttpException;
use App\Utils\Paginator;
use App\Utils\Request;
use App\Utils\Response;

final class PropertyController
{
    private const FILTER_KEYS = ['q', 'deal', 'type', 'district', 'price_min', 'price_max', 'rooms', 'area_min', 'area_max',
        'floor_min', 'floor_max', 'renovation', 'furnished', 'year_min', 'year_max', 'realtor_id', 'featured'];

    private function filters(Request $request): array
    {
        $filters = [];
        foreach (self::FILTER_KEYS as $key) {
            $value = $request->query($key);
            if ($value !== null && $value !== '') {
                $filters[$key] = is_array($value) ? implode(',', $value) : (string)$value;
            }
        }
        if (isset($filters['q'])) {
            $filters['q'] = mb_substr($filters['q'], 0, 100);
        }
        return $filters;
    }

    private function statuses(Request $request): array
    {
        return filter_var($request->query('available'), FILTER_VALIDATE_BOOLEAN) ? ['published'] : Property::PUBLIC_STATUSES;
    }

    private function withFavorites(array $items, Request $request): array
    {
        $ids = $request->userId() ? array_flip((new FavoriteRepository())->ids($request->userId())) : [];
        return array_map(fn($i) => $i + ['is_favorite' => isset($ids[$i['id']])], $items);
    }

    public function index(Request $request): void
    {
        [$page, $perPage] = Paginator::fromRequest($request, 12, 48);
        $service = new PropertyService();
        $result = $service->repository()->search($this->filters($request), $this->statuses($request), $page, $perPage, (string)$request->query('sort', 'newest'));
        $items = $this->withFavorites(Property::toListItems($result['items'], $service->rate()), $request);
        Response::ok($items, Paginator::meta($result['total'], $page, $perPage) + ['usd_rate' => $service->rate()]);
    }

    public function map(Request $request): void
    {
        $service = new PropertyService();
        $rows = $service->repository()->mapPoints($this->filters($request), $this->statuses($request));
        Response::ok(Property::toListItems($rows, $service->rate()));
    }

    public function show(Request $request): void
    {
        $id = $request->intParam('id');
        $secret = (require dirname(__DIR__) . '/config/app.php')['jwt_secret'];
        $visitor = hash('sha256', $request->ip() . '|' . ($request->header('user-agent') ?? '') . '|' . $secret);
        Response::ok((new PropertyService())->detail($id, $request->user(), $visitor));
    }

    public function similar(Request $request): void
    {
        $service = new PropertyService();
        $property = $service->repository()->find($request->intParam('id'));
        if (!$property) {
            throw HttpException::notFound('Объект не найден');
        }
        $rows = $service->repository()->similar($property, 4);
        Response::ok($this->withFavorites(Property::toListItems($rows, $service->rate()), $request));
    }

    public function store(Request $request): void
    {
        Response::created((new PropertyService())->create($request->requireUser(), $request->json()));
    }

    public function update(Request $request): void
    {
        Response::ok((new PropertyService())->update($request->requireUser(), $request->intParam('id'), $request->json()));
    }

    public function status(Request $request): void
    {
        $status = (string)$request->input('status', '');
        Response::ok((new PropertyService())->changeStatus($request->requireUser(), $request->intParam('id'), $status));
    }

    public function destroy(Request $request): void
    {
        (new PropertyService())->delete($request->requireUser(), $request->intParam('id'));
        Response::message('Объявление удалено');
    }

    /** Объекты для страницы избранного неавторизованного пользователя (из localStorage). */
    public function byIds(Request $request): void
    {
        $ids = array_slice(array_filter(array_map('intval', explode(',', (string)$request->query('ids', '')))), 0, 100);
        if (!$ids) {
            Response::ok([]);
        }
        $service = new PropertyService();
        $result = $service->repository()->search(['ids' => $ids], Property::PUBLIC_STATUSES, 1, 100);
        Response::ok($this->withFavorites(Property::toListItems($result['items'], $service->rate()), $request));
    }
}
