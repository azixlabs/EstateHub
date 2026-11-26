<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Models\ViewingRequest;
use App\Repositories\ViewingRequestRepository;
use App\Services\ViewingRequestService;
use App\Utils\Paginator;
use App\Utils\Request;
use App\Utils\Response;

final class ViewingRequestController
{
    /** Список: посетитель — свои заявки, риелтор — по своим объектам, админ — все. */
    public function index(Request $request): void
    {
        $user = $request->requireUser();
        [$page, $perPage] = Paginator::fromRequest($request, 20, 100);
        $filters = [
            'status' => $request->query('status'),
            'q' => $request->query('q'),
            'property_id' => $request->query('property_id'),
            'from' => $request->query('from'),
            'to' => $request->query('to'),
            'order' => $request->query('order'),
        ];
        foreach (['from', 'to'] as $key) {
            if ($filters[$key] && !preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)$filters[$key])) {
                $filters[$key] = null;
            }
        }
        $scope = $request->query('scope');
        if ($user['role'] === 'realtor' && $scope !== 'mine') {
            $filters['realtor_id'] = (int)$user['id'];
        } elseif ($user['role'] !== 'admin' || $scope === 'mine') {
            $filters['user_id'] = (int)$user['id'];
        }
        $result = (new ViewingRequestRepository())->paginate($filters, $page, $perPage);
        Response::ok(array_map([ViewingRequest::class, 'toArray'], $result['items']), Paginator::meta($result['total'], $page, $perPage));
    }

    public function show(Request $request): void
    {
        $row = (new ViewingRequestService())->find($request->intParam('id'), $request->requireUser());
        Response::ok(ViewingRequest::toArray($row));
    }

    public function store(Request $request): void
    {
        Response::created((new ViewingRequestService())->create($request->requireUser(), $request->json()));
    }

    public function status(Request $request): void
    {
        Response::ok((new ViewingRequestService())->updateStatus($request->requireUser(), $request->intParam('id'), $request->json()));
    }

    public function cancel(Request $request): void
    {
        Response::ok((new ViewingRequestService())->cancel($request->requireUser(), $request->intParam('id')));
    }
}
