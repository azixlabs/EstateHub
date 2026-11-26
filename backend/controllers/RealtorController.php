<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Models\Property;
use App\Models\User;
use App\Models\ViewingRequest;
use App\Repositories\PropertyRepository;
use App\Repositories\RealtorRepository;
use App\Repositories\ReviewRepository;
use App\Repositories\SettingsRepository;
use App\Repositories\StatsRepository;
use App\Repositories\ViewingRequestRepository;
use App\Utils\HttpException;
use App\Utils\Paginator;
use App\Utils\Request;
use App\Utils\Response;

final class RealtorController
{
    public function index(Request $request): void
    {
        $rows = (new RealtorRepository())->listPublic($request->query('q') ? mb_substr((string)$request->query('q'), 0, 100) : null);
        Response::ok(array_map(fn($r) => User::realtorToArray($r), $rows));
    }

    public function show(Request $request): void
    {
        $id = $request->intParam('id');
        $row = (new RealtorRepository())->findPublic($id);
        if (!$row || !$row['is_public']) {
            throw HttpException::notFound('Риелтор не найден');
        }
        $rate = (new SettingsRepository())->usdRate();
        $properties = (new PropertyRepository($rate))->search(['realtor_id' => $id], ['published', 'reserved'], 1, 24, 'newest');
        $reviews = (new ReviewRepository())->published($id, 20);
        Response::ok([
            'realtor' => User::realtorToArray($row),
            'properties' => Property::toListItems($properties['items'], $rate),
            'reviews' => array_map([ReviewController::class, 'format'], $reviews),
        ]);
    }

    /** Объявления текущего риелтора (кабинет). */
    public function properties(Request $request): void
    {
        $user = $request->requireUser();
        [$page, $perPage] = Paginator::fromRequest($request, 10, 100);
        $rate = (new SettingsRepository())->usdRate();
        $result = (new PropertyRepository($rate))->manageList([
            'realtor_id' => (int)$user['id'],
            'status' => $request->query('status'),
            'q' => $request->query('q'),
            'deal' => $request->query('deal'),
            'type' => $request->query('type'),
        ], $page, $perPage);
        Response::ok(Property::toListItems($result['items'], $rate), Paginator::meta($result['total'], $page, $perPage));
    }

    public function statistics(Request $request): void
    {
        $user = $request->requireUser();
        $stats = (new StatsRepository())->realtor((int)$user['id']);
        $requests = new ViewingRequestRepository();
        $stats['latest_requests'] = array_map([ViewingRequest::class, 'toArray'], $requests->paginate(['realtor_id' => (int)$user['id']], 1, 6)['items']);
        $stats['upcoming'] = array_map([ViewingRequest::class, 'toArray'], $requests->paginate([
            'realtor_id' => (int)$user['id'], 'status' => 'confirmed', 'from' => date('Y-m-d'), 'order' => 'schedule',
        ], 1, 6)['items']);
        Response::ok($stats);
    }
}
