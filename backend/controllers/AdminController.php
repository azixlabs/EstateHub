<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Models\Property;
use App\Models\User;
use App\Repositories\ContactRepository;
use App\Repositories\LookupRepository;
use App\Repositories\NotificationRepository;
use App\Repositories\PropertyRepository;
use App\Repositories\RealtorRepository;
use App\Repositories\ReviewRepository;
use App\Repositories\SettingsRepository;
use App\Repositories\StatsRepository;
use App\Repositories\UserRepository;
use App\Services\PropertyService;
use App\Utils\HttpException;
use App\Utils\Paginator;
use App\Utils\Request;
use App\Utils\Response;
use App\Utils\Validator;

/** Панель администратора. Все маршруты защищены ролью admin в routes/api.php. */
final class AdminController
{
    public function statistics(Request $request): void
    {
        Response::ok((new StatsRepository())->admin());
    }

    // ---------------------------------------------------------------- пользователи

    public function users(Request $request): void
    {
        [$page, $perPage] = Paginator::fromRequest($request, 15, 100);
        $role = $request->query('role');
        $status = $request->query('status');
        $result = (new UserRepository())->paginate([
            'q' => $request->query('q') ? mb_substr((string)$request->query('q'), 0, 100) : null,
            'role' => in_array($role, User::ROLES, true) ? $role : null,
            'status' => in_array($status, User::STATUSES, true) ? $status : null,
        ], $page, $perPage);
        Response::ok(array_map([User::class, 'toArray'], $result['items']), Paginator::meta($result['total'], $page, $perPage));
    }

    private function targetUser(Request $request): array
    {
        $id = $request->intParam('id');
        if ($id === (int)$request->requireUser()['id']) {
            throw HttpException::conflict('Нельзя изменить собственную учётную запись через панель администратора');
        }
        $user = (new UserRepository())->findById($id);
        if (!$user) {
            throw HttpException::notFound('Пользователь не найден');
        }
        return $user;
    }

    public function userStatus(Request $request): void
    {
        $user = $this->targetUser($request);
        $data = Validator::validate($request->json(), ['status' => 'required|in:active,blocked']);
        $repo = new UserRepository();
        $repo->setStatus((int)$user['id'], $data['status']);
        if ($data['status'] === 'active') {
            (new NotificationRepository())->create((int)$user['id'], 'account', 'Аккаунт разблокирован', 'Доступ к аккаунту восстановлен администратором.');
        }
        Response::ok(User::toArray($repo->findById((int)$user['id'])));
    }

    public function userRole(Request $request): void
    {
        $user = $this->targetUser($request);
        $data = Validator::validate($request->json(), ['role' => 'required|in:' . implode(',', User::ROLES)]);
        if ($user['role'] === 'realtor' && $data['role'] !== 'realtor') {
            $count = (new PropertyRepository())->manageList(['realtor_id' => (int)$user['id']], 1, 1)['total'];
            if ($count > 0) {
                throw HttpException::conflict("У риелтора {$count} объявлений. Удалите их перед сменой роли");
            }
        }
        $repo = new UserRepository();
        $repo->setRole((int)$user['id'], $data['role']);
        if ($data['role'] === 'realtor') {
            (new RealtorRepository())->ensureProfile((int)$user['id']);
            (new NotificationRepository())->create((int)$user['id'], 'account', 'Вам назначена роль риелтора', 'Теперь вам доступен кабинет риелтора.', '/realtor');
        }
        Response::ok(User::toArray($repo->findById((int)$user['id'])));
    }

    public function realtors(Request $request): void
    {
        Response::ok(array_map(fn($r) => User::realtorToArray($r), (new RealtorRepository())->listAll()));
    }

    public function realtorUpdate(Request $request): void
    {
        $id = $request->intParam('id');
        if (!(new RealtorRepository())->find($id)) {
            throw HttpException::notFound('Риелтор не найден');
        }
        $data = Validator::validate($request->json(), [
            'position' => 'string|max:120',
            'deals_count' => 'int|min:0|max:100000',
            'is_public' => 'bool',
        ]);
        (new RealtorRepository())->updateProfile($id, $data);
        Response::ok(User::realtorToArray((new RealtorRepository())->find($id)));
    }

    // ---------------------------------------------------------------- объекты

    public function properties(Request $request): void
    {
        [$page, $perPage] = Paginator::fromRequest($request, 15, 100);
        $rate = (new SettingsRepository())->usdRate();
        $result = (new PropertyRepository($rate))->manageList([
            'status' => $request->query('status'),
            'q' => $request->query('q'),
            'deal' => $request->query('deal'),
            'type' => $request->query('type'),
            'realtor_id' => $request->query('realtor_id'),
        ], $page, $perPage);
        Response::ok(Property::toListItems($result['items'], $rate), Paginator::meta($result['total'], $page, $perPage));
    }

    public function moderation(Request $request): void
    {
        $data = Validator::validate($request->json(), [
            'action' => 'required|in:approve,reject',
            'comment' => 'nullable|string|max:500',
        ]);
        Response::ok((new PropertyService())->moderate($request->requireUser(), $request->intParam('id'), $data['action'], $data['comment'] ?? null));
    }

    public function feature(Request $request): void
    {
        $data = Validator::validate($request->json(), ['is_featured' => 'required|bool']);
        Response::ok((new PropertyService())->update($request->requireUser(), $request->intParam('id'), ['is_featured' => $data['is_featured']]));
    }

    // ---------------------------------------------------------------- справочники

    private function lookupRules(bool $partial, string $entity): array
    {
        $req = $partial ? '' : 'required|';
        $rules = [
            'name' => "{$req}string|min:2|max:120",
            'slug' => "{$req}string|min:2|max:64",
            'description' => 'nullable|string|max:' . ($entity === 'district' ? 500 : 255),
            'image_url' => 'nullable|url|max:500',
            'sort_order' => 'int|min:0|max:1000',
            'is_active' => 'bool',
        ];
        if ($entity === 'district') {
            $rules['latitude'] = 'nullable|numeric|min:-90|max:90';
            $rules['longitude'] = 'nullable|numeric|min:-180|max:180';
        } else {
            $rules['icon'] = 'string|max:64';
        }
        return $rules;
    }

    private function saveLookup(Request $request, string $entity, ?int $id): array
    {
        $repo = new LookupRepository();
        if ($id !== null && !$repo->find($entity, $id)) {
            throw HttpException::notFound();
        }
        $data = Validator::validate($request->json(), $this->lookupRules($id !== null, $entity));
        if (isset($data['slug'])) {
            $data['slug'] = strtolower($data['slug']);
            if (!preg_match('/^[a-z0-9-]+$/', $data['slug'])) {
                throw HttpException::validation(['slug' => 'Только латинские буквы, цифры и дефис']);
            }
            if ($repo->slugExists($entity, $data['slug'], $id ?? 0)) {
                throw HttpException::validation(['slug' => 'Такой идентификатор уже используется']);
            }
        }
        if (isset($data['name']) && $repo->nameExists($entity, $data['name'], $id ?? 0)) {
            throw HttpException::validation(['name' => 'Запись с таким названием уже существует']);
        }
        foreach ($data as $k => $v) {
            if (is_bool($v)) {
                $data[$k] = (int)$v;
            }
        }
        if ($id === null) {
            $id = $repo->create($entity, $data);
        } else {
            $repo->update($entity, $id, $data);
        }
        $list = $entity === 'district' ? $repo->districts(false) : $repo->propertyTypes(false);
        foreach ($list as $row) {
            if ((int)$row['id'] === $id) {
                return $entity === 'district' ? LookupController::formatDistrict($row) : LookupController::formatType($row);
            }
        }
        return [];
    }

    private function deleteLookup(Request $request, string $entity): void
    {
        $id = $request->intParam('id');
        $repo = new LookupRepository();
        if (!$repo->find($entity, $id)) {
            throw HttpException::notFound();
        }
        $used = $repo->usageCount($entity, $id);
        if ($used > 0) {
            throw HttpException::conflict("Нельзя удалить: используется в {$used} объявлениях. Вы можете скрыть запись, сняв флаг активности");
        }
        $repo->delete($entity, $id);
        Response::message('Запись удалена');
    }

    public function propertyTypes(Request $request): void
    {
        Response::ok(array_map([LookupController::class, 'formatType'], (new LookupRepository())->propertyTypes(false)));
    }

    public function propertyTypeStore(Request $request): void
    {
        Response::created($this->saveLookup($request, 'type', null));
    }

    public function propertyTypeUpdate(Request $request): void
    {
        Response::ok($this->saveLookup($request, 'type', $request->intParam('id')));
    }

    public function propertyTypeDelete(Request $request): void
    {
        $this->deleteLookup($request, 'type');
    }

    public function districts(Request $request): void
    {
        Response::ok(array_map([LookupController::class, 'formatDistrict'], (new LookupRepository())->districts(false)));
    }

    public function districtStore(Request $request): void
    {
        Response::created($this->saveLookup($request, 'district', null));
    }

    public function districtUpdate(Request $request): void
    {
        Response::ok($this->saveLookup($request, 'district', $request->intParam('id')));
    }

    public function districtDelete(Request $request): void
    {
        $this->deleteLookup($request, 'district');
    }

    // ---------------------------------------------------------------- настройки

    private const SETTINGS = [
        'usd_rate' => 'required|numeric|min:1|max:1000',
        'site_phone' => 'required|string|max:64',
        'site_email' => 'required|email|max:190',
        'site_address' => 'required|string|max:255',
        'working_hours' => 'required|string|max:120',
        'moderation_required' => 'required|bool',
    ];

    public function settings(Request $request): void
    {
        $all = (new SettingsRepository())->all();
        $result = [];
        foreach (array_keys(self::SETTINGS) as $key) {
            $result[$key] = $all[$key] ?? null;
        }
        $result['usd_rate'] = (float)$result['usd_rate'];
        $result['moderation_required'] = ($result['moderation_required'] ?? '1') === '1';
        Response::ok($result);
    }

    public function settingsUpdate(Request $request): void
    {
        $data = Validator::validate($request->json(), self::SETTINGS);
        $repo = new SettingsRepository();
        foreach ($data as $key => $value) {
            $repo->set($key, is_bool($value) ? ($value ? '1' : '0') : (string)$value);
        }
        $this->settings($request);
    }

    // ---------------------------------------------------------------- обратная связь и отзывы

    public function messages(Request $request): void
    {
        $status = $request->query('status');
        Response::ok((new ContactRepository())->all(in_array($status, ['new', 'processed'], true) ? $status : null));
    }

    public function messageStatus(Request $request): void
    {
        $data = Validator::validate($request->json(), ['status' => 'required|in:new,processed']);
        (new ContactRepository())->setStatus($request->intParam('id'), $data['status']);
        Response::message('Статус сообщения обновлён');
    }

    public function reviews(Request $request): void
    {
        Response::ok(array_map([ReviewController::class, 'format'], (new ReviewRepository())->all($request->query('status'))));
    }

    public function reviewPublish(Request $request): void
    {
        $data = Validator::validate($request->json(), ['is_published' => 'required|bool']);
        (new ReviewRepository())->setPublished($request->intParam('id'), $data['is_published']);
        Response::message($data['is_published'] ? 'Отзыв опубликован' : 'Отзыв скрыт');
    }

    public function reviewDelete(Request $request): void
    {
        if (!(new ReviewRepository())->delete($request->intParam('id'))) {
            throw HttpException::notFound('Отзыв не найден');
        }
        Response::message('Отзыв удалён');
    }
}
