<?php
declare(strict_types=1);

namespace App\Services;

use App\Models\Property;
use App\Models\User;
use App\Repositories\LookupRepository;
use App\Repositories\NotificationRepository;
use App\Repositories\PropertyRepository;
use App\Repositories\RealtorRepository;
use App\Repositories\SettingsRepository;
use App\Repositories\UserRepository;
use App\Utils\HttpException;
use App\Utils\Validator;

/** Бизнес-логика объявлений: валидация, права доступа, статусы, модерация. */
final class PropertyService
{
    private PropertyRepository $properties;
    private SettingsRepository $settings;
    private LookupRepository $lookups;
    private NotificationRepository $notifications;
    private float $rate;

    public function __construct()
    {
        $this->settings = new SettingsRepository();
        $this->rate = $this->settings->usdRate();
        $this->properties = new PropertyRepository($this->rate);
        $this->lookups = new LookupRepository();
        $this->notifications = new NotificationRepository();
    }

    public function rate(): float
    {
        return $this->rate;
    }

    public function repository(): PropertyRepository
    {
        return $this->properties;
    }

    private function moderationRequired(): bool
    {
        return $this->settings->get('moderation_required', '1') === '1';
    }

    /** Найти объект, к которому у пользователя есть права управления. */
    public function findManageable(int $id, array $user): array
    {
        $property = $this->properties->find($id);
        if (!$property) {
            throw HttpException::notFound('Объект не найден');
        }
        if ($user['role'] !== 'admin' && (int)$property['realtor_id'] !== (int)$user['id']) {
            throw HttpException::forbidden('Вы можете управлять только собственными объявлениями');
        }
        return $property;
    }

    /** Полная карточка объекта с проверкой видимости. */
    public function detail(int $id, ?array $viewer, ?string $visitorHash = null): array
    {
        $row = $this->properties->find($id);
        if (!$row) {
            throw HttpException::notFound('Объект не найден');
        }
        $isOwner = $viewer && (int)$row['realtor_id'] === (int)$viewer['id'];
        $isAdmin = $viewer && $viewer['role'] === 'admin';
        if (!in_array($row['status'], Property::PUBLIC_STATUSES, true) && !$isOwner && !$isAdmin) {
            throw HttpException::notFound('Объект не найден или снят с публикации');
        }
        if ($visitorHash && !$isOwner && !$isAdmin && in_array($row['status'], Property::PUBLIC_STATUSES, true)) {
            $this->properties->recordView($id, $viewer ? (int)$viewer['id'] : null, $visitorHash);
            $row['views_count'] = (int)$row['views_count'] + 1;
        }
        $item = Property::toListItem($row, $this->rate);
        $item['description'] = $row['description'];
        $item['building_type'] = $row['building_type'];
        $item['moderation_comment'] = $row['moderation_comment'];
        $item['images'] = array_map(fn($i) => [
            'id' => (int)$i['id'], 'url' => $i['url'], 'is_cover' => (bool)$i['is_cover'], 'sort_order' => (int)$i['sort_order'],
        ], $this->properties->images($id));
        $item['amenities'] = array_map(fn($a) => ['id' => (int)$a['id'], 'slug' => $a['slug'], 'name' => $a['name'], 'icon' => $a['icon']], $this->properties->amenities($id));
        $realtor = (new RealtorRepository())->find((int)$row['realtor_id']);
        $item['realtor'] = $realtor ? User::realtorToArray($realtor) : null;
        $item['is_favorite'] = $viewer ? $this->properties->isFavorite($id, (int)$viewer['id']) : false;
        $item['favorites_count'] = $this->properties->favoritesCount($id);
        $item['is_bookable'] = in_array($row['status'], Property::BOOKABLE_STATUSES, true);
        $item['can_manage'] = $isOwner || $isAdmin;
        return $item;
    }

    /** Правила валидации полей объявления. */
    private function rules(bool $partial): array
    {
        $req = $partial ? '' : 'required|';
        $year = (int)date('Y') + 5;
        return [
            'title' => "{$req}string|min:5|max:190",
            'description' => "{$req}text|min:20|max:5000",
            'property_type_id' => "{$req}int|min:1",
            'district_id' => "{$req}int|min:1",
            'deal_type' => "{$req}in:sale,rent",
            'price' => "{$req}numeric|min:1|max:999999999999",
            'currency' => "{$req}in:KGS,USD",
            'address' => "{$req}string|min:5|max:255",
            'latitude' => 'nullable|numeric|min:-90|max:90',
            'longitude' => 'nullable|numeric|min:-180|max:180',
            'area_total' => "{$req}numeric|min:1|max:1000000",
            'area_living' => 'nullable|numeric|min:1|max:100000',
            'rooms' => 'nullable|int|min:0|max:50',
            'floor' => 'nullable|int|min:-3|max:200',
            'floors_total' => 'nullable|int|min:1|max:200',
            'building_type' => 'nullable|in:' . implode(',', Property::BUILDING_TYPES),
            'year_built' => "nullable|int|min:1900|max:{$year}",
            'renovation' => 'in:' . implode(',', Property::RENOVATIONS),
            'furnished' => 'bool',
            'amenity_ids' => 'array',
            'images' => 'array',
            'status' => 'in:' . implode(',', Property::STATUSES),
            'is_featured' => 'bool',
        ];
    }

    private function validate(array $input, bool $partial, ?array $existing = null): array
    {
        $data = Validator::validate($input, $this->rules($partial));
        $errors = [];

        if (isset($data['property_type_id']) && !$this->lookups->typeExists($data['property_type_id'])) {
            $errors['property_type_id'] = 'Категория не найдена';
        }
        if (isset($data['district_id']) && !$this->lookups->districtExists($data['district_id'])) {
            $errors['district_id'] = 'Район не найден';
        }
        $floor = array_key_exists('floor', $data) ? $data['floor'] : ($existing['floor'] ?? null);
        $floors = array_key_exists('floors_total', $data) ? $data['floors_total'] : ($existing['floors_total'] ?? null);
        if ($floor !== null && $floors !== null && $floor > $floors) {
            $errors['floor'] = 'Этаж не может быть больше этажности здания';
        }
        $area = $data['area_total'] ?? ($existing['area_total'] ?? null);
        $living = array_key_exists('area_living', $data) ? $data['area_living'] : ($existing['area_living'] ?? null);
        if ($area !== null && $living !== null && (float)$living > (float)$area) {
            $errors['area_living'] = 'Жилая площадь не может превышать общую';
        }
        if (isset($data['amenity_ids'])) {
            $ids = array_values(array_filter($data['amenity_ids'], fn($v) => filter_var($v, FILTER_VALIDATE_INT) !== false));
            if (count($ids) !== count($data['amenity_ids']) || !$this->lookups->amenityIdsExist(array_map('intval', $ids))) {
                $errors['amenity_ids'] = 'Выбраны несуществующие удобства';
            }
            $data['amenity_ids'] = array_map('intval', $ids);
        }
        if (isset($data['images'])) {
            if (count($data['images']) > 20) {
                $errors['images'] = 'Можно добавить не более 20 фотографий';
            }
            $clean = [];
            foreach ($data['images'] as $image) {
                $url = is_array($image) ? (string)($image['url'] ?? '') : (string)$image;
                $isValid = preg_match('#^/uploads/[a-f0-9]{32}\.(jpg|png|webp)$#', $url) || preg_match('#^https://[a-z0-9.-]+/[^\s"<>]*$#i', $url);
                if (!$isValid || strlen($url) > 500) {
                    $errors['images'] = 'Некорректная ссылка на изображение';
                    break;
                }
                $clean[] = ['url' => $url, 'is_cover' => is_array($image) && !empty($image['is_cover'])];
            }
            $data['images'] = $clean;
        }
        if ($errors) {
            throw HttpException::validation($errors);
        }
        return $data;
    }

    private function columns(array $data): array
    {
        $columns = [];
        $fields = ['title', 'description', 'property_type_id', 'district_id', 'deal_type', 'price', 'currency', 'address', 'latitude', 'longitude',
            'area_total', 'area_living', 'rooms', 'floor', 'floors_total', 'building_type', 'year_built', 'renovation', 'furnished'];
        foreach ($fields as $field) {
            if (array_key_exists($field, $data)) {
                $columns[$field] = is_bool($data[$field]) ? (int)$data[$field] : $data[$field];
            }
        }
        return $columns;
    }

    public function create(array $user, array $input): array
    {
        $data = $this->validate($input, false);
        if (empty($data['images'])) {
            throw HttpException::validation(['images' => 'Добавьте хотя бы одну фотографию']);
        }
        $requested = $data['status'] ?? 'draft';
        if ($user['role'] === 'admin') {
            $status = $requested;
        } else {
            if (!in_array($requested, ['draft', 'moderation'], true)) {
                $requested = 'moderation';
            }
            $status = ($requested === 'moderation' && !$this->moderationRequired()) ? 'published' : $requested;
        }
        $columns = $this->columns($data) + ['renovation' => 'cosmetic', 'furnished' => 0];
        $columns['realtor_id'] = (int)$user['id'];
        $columns['status'] = $status;
        if ($user['role'] === 'admin' && isset($data['is_featured'])) {
            $columns['is_featured'] = (int)$data['is_featured'];
        }
        if ($status === 'published') {
            $columns['published_at'] = date('Y-m-d H:i:s');
        }

        $id = $this->properties->transaction(function () use ($columns, $data) {
            $id = $this->properties->create($columns);
            $this->properties->replaceImages($id, $data['images']);
            $this->properties->replaceAmenities($id, $data['amenity_ids'] ?? []);
            return $id;
        });
        if ($status === 'moderation') {
            $this->notifyAdmins('Новое объявление на модерации', "«{$data['title']}» ожидает проверки.");
        }
        return $this->detail($id, $user);
    }

    public function update(array $user, int $id, array $input): array
    {
        $existing = $this->findManageable($id, $user);
        $data = $this->validate($input, true, $existing);
        if (array_key_exists('images', $data) && !$data['images']) {
            throw HttpException::validation(['images' => 'Добавьте хотя бы одну фотографию']);
        }
        $columns = $this->columns($data);
        if ($user['role'] === 'admin' && isset($data['is_featured'])) {
            $columns['is_featured'] = (int)$data['is_featured'];
        }
        if (isset($data['status']) && $data['status'] !== $existing['status']) {
            $columns = array_merge($columns, $this->statusColumns($user, $existing, $data['status']));
        } elseif ($user['role'] !== 'admin' && $existing['status'] === 'rejected' && $columns) {
            // исправленное отклонённое объявление возвращается в черновики
            $columns['status'] = 'draft';
        }

        $this->properties->transaction(function () use ($id, $columns, $data) {
            $this->properties->update($id, $columns);
            if (array_key_exists('images', $data)) {
                $this->properties->replaceImages($id, $data['images']);
            }
            if (array_key_exists('amenity_ids', $data)) {
                $this->properties->replaceAmenities($id, $data['amenity_ids']);
            }
        });
        if (($columns['status'] ?? null) === 'moderation') {
            $this->notifyAdmins('Объявление отправлено на модерацию', "«" . ($data['title'] ?? $existing['title']) . "» ожидает проверки.");
        }
        return $this->detail($id, $user);
    }

    /** Проверяет допустимость смены статуса и возвращает изменяемые колонки. */
    private function statusColumns(array $user, array $property, string $target): array
    {
        $current = $property['status'];
        if ($user['role'] !== 'admin') {
            $transitions = [
                'draft' => ['moderation', 'archived'],
                'rejected' => ['draft', 'moderation', 'archived'],
                'moderation' => ['draft'],
                'published' => ['reserved', 'sold', 'rented', 'archived'],
                'reserved' => ['published', 'sold', 'rented', 'archived'],
                'sold' => ['published', 'archived'],
                'rented' => ['published', 'archived'],
                'archived' => ['draft', 'moderation'],
            ];
            if (!in_array($target, $transitions[$current] ?? [], true)) {
                throw HttpException::validation(['status' => 'Недопустимая смена статуса объявления']);
            }
            if ($target === 'sold' && $property['deal_type'] !== 'sale') {
                throw HttpException::validation(['status' => 'Статус «Продан» доступен только для объектов на продажу']);
            }
            if ($target === 'rented' && $property['deal_type'] !== 'rent') {
                throw HttpException::validation(['status' => 'Статус «Сдан» доступен только для объектов в аренду']);
            }
            if ($target === 'moderation' && !$this->moderationRequired()) {
                $target = 'published';
            }
        }
        $columns = ['status' => $target];
        if ($target === 'published' && !$property['published_at']) {
            $columns['published_at'] = date('Y-m-d H:i:s');
        }
        if ($target === 'moderation') {
            $columns['moderation_comment'] = null;
        }
        return $columns;
    }

    public function changeStatus(array $user, int $id, string $status): array
    {
        if (!in_array($status, Property::STATUSES, true)) {
            throw HttpException::validation(['status' => 'Недопустимый статус']);
        }
        $property = $this->findManageable($id, $user);
        if ($property['status'] === $status) {
            return $this->detail($id, $user);
        }
        $columns = $this->statusColumns($user, $property, $status);
        $this->properties->update($id, $columns);
        if ($columns['status'] === 'moderation') {
            $this->notifyAdmins('Объявление отправлено на модерацию', "«{$property['title']}» ожидает проверки.");
        }
        return $this->detail($id, $user);
    }

    public function moderate(array $admin, int $id, string $action, ?string $comment): array
    {
        $property = $this->properties->find($id);
        if (!$property) {
            throw HttpException::notFound('Объект не найден');
        }
        if ($action === 'approve') {
            $columns = ['status' => 'published', 'moderation_comment' => null];
            if (!$property['published_at']) {
                $columns['published_at'] = date('Y-m-d H:i:s');
            }
            $this->properties->update($id, $columns);
            $this->notifications->create((int)$property['realtor_id'], 'moderation', 'Объявление опубликовано', "«{$property['title']}» прошло модерацию и опубликовано в каталоге.", '/realtor/properties');
        } else {
            if (!$comment) {
                throw HttpException::validation(['comment' => 'Укажите причину отклонения']);
            }
            $this->properties->update($id, ['status' => 'rejected', 'moderation_comment' => $comment]);
            $this->notifications->create((int)$property['realtor_id'], 'moderation', 'Объявление отклонено', "«{$property['title']}»: {$comment}", '/realtor/properties');
        }
        return $this->detail($id, $admin);
    }

    public function delete(array $user, int $id): void
    {
        $this->findManageable($id, $user);
        $this->properties->delete($id);
    }

    private function notifyAdmins(string $title, string $body): void
    {
        foreach ((new UserRepository())->idsByRole('admin') as $adminId) {
            $this->notifications->create($adminId, 'moderation', $title, $body, '/admin/moderation');
        }
    }
}
