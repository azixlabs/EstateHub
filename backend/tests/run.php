<?php
declare(strict_types=1);

/**
 * Интеграционные тесты REST API EstateHub.
 *
 * Требования: запущенный backend и база с данными из database/seed.sql.
 *   php -S localhost:8000 -t public public/index.php
 *   php tests/run.php [http://localhost:8000/api]
 *
 * Тесты создают и удаляют собственные данные, демонстрационные записи не изменяются.
 */

$base = rtrim($argv[1] ?? getenv('API_URL') ?: 'http://localhost:8000/api', '/');
$passed = 0;
$failed = 0;

final class Client
{
    private array $cookies = [];
    public ?string $csrf = null;

    public function __construct(private readonly string $base)
    {
    }

    public function request(string $method, string $path, ?array $body = null, array $headers = [], bool $sendCsrf = true): array
    {
        $ch = curl_init($this->base . $path);
        $h = ['Accept: application/json'];
        if ($body !== null) {
            $h[] = 'Content-Type: application/json';
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body, JSON_UNESCAPED_UNICODE));
        }
        if ($this->csrf && $sendCsrf) {
            $h[] = 'X-CSRF-Token: ' . $this->csrf;
        }
        if ($this->cookies) {
            $h[] = 'Cookie: ' . implode('; ', array_map(fn($k, $v) => "{$k}={$v}", array_keys($this->cookies), $this->cookies));
        }
        curl_setopt_array($ch, [
            CURLOPT_CUSTOMREQUEST => $method,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HEADER => true,
            CURLOPT_HTTPHEADER => array_merge($h, $headers),
        ]);
        $raw = curl_exec($ch);
        $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $headerSize = curl_getinfo($ch, CURLINFO_HEADER_SIZE);
        curl_close($ch);
        if ($raw === false) {
            throw new RuntimeException("Сервер недоступен: {$this->base}");
        }
        $rawHeaders = substr($raw, 0, $headerSize);
        foreach (explode("\r\n", $rawHeaders) as $line) {
            if (preg_match('/^Set-Cookie:\s*([^=]+)=([^;]*)/i', $line, $m)) {
                if ($m[2] === '' || str_contains(strtolower($line), 'expires=thu, 01 jan 1970') || preg_match('/max-age=0/i', $line)) {
                    unset($this->cookies[$m[1]]);
                } else {
                    $this->cookies[$m[1]] = $m[2];
                }
            }
        }
        $json = json_decode(substr($raw, $headerSize), true);
        return [$status, $json ?? []];
    }

    public function login(string $email, string $password): array
    {
        [$status, $json] = $this->request('POST', '/auth/login', ['email' => $email, 'password' => $password]);
        $this->csrf = $json['data']['csrf_token'] ?? null;
        return [$status, $json];
    }
}

function check(string $name, bool $condition, string $details = ''): void
{
    global $passed, $failed;
    if ($condition) {
        $passed++;
        echo "  \033[32m✓\033[0m {$name}\n";
    } else {
        $failed++;
        echo "  \033[31m✗ {$name}\033[0m" . ($details ? " — {$details}" : '') . "\n";
    }
}

function section(string $title): void
{
    echo "\n\033[1m{$title}\033[0m\n";
}

try {
    // ------------------------------------------------------------------ публичные маршруты
    section('Публичный каталог');
    $guest = new Client($base);
    [$s, $j] = $guest->request('GET', '/properties?per_page=5');
    check('GET /properties → 200', $s === 200);
    check('пагинация возвращает meta.total', ($j['meta']['total'] ?? 0) > 0);
    check('в каталоге нет черновиков и объявлений на модерации', !array_filter($j['data'] ?? [], fn($p) => in_array($p['status'], ['draft', 'moderation', 'rejected', 'archived'], true)));

    [$s, $j] = $guest->request('GET', '/properties?deal=rent&sort=price_asc&per_page=48');
    $prices = array_column($j['data'] ?? [], 'price_kgs');
    $sorted = $prices;
    sort($sorted);
    check('фильтр по типу сделки', !array_filter($j['data'] ?? [], fn($p) => $p['deal_type'] !== 'rent'));
    check('сортировка по возрастанию цены', $prices === $sorted);

    [$s, $j] = $guest->request('GET', '/properties?available=1&per_page=48');
    check('фильтр «только доступные»', !array_filter($j['data'] ?? [], fn($p) => $p['status'] !== 'published'));

    [$s, $j] = $guest->request('GET', "/properties?q=" . urlencode("' OR 1=1 -- "));
    check('SQL-инъекция в поиске не ломает запрос', $s === 200 && ($j['meta']['total'] ?? -1) === 0);

    [$s, $j] = $guest->request('GET', '/properties/1');
    check('GET /properties/1 → 200 с фотографиями', $s === 200 && count($j['data']['images'] ?? []) > 0);
    [$s] = $guest->request('GET', '/properties/34');
    check('черновик недоступен гостю → 404', $s === 404);
    [$s] = $guest->request('GET', '/properties/1/similar');
    check('GET /properties/1/similar → 200', $s === 200);
    [$s, $j] = $guest->request('GET', '/properties/map?deal=sale');
    check('GET /properties/map → точки с координатами', $s === 200 && isset($j['data'][0]['latitude']));
    foreach (['/districts', '/property-types', '/amenities', '/realtors', '/realtors/2', '/reviews', '/site'] as $path) {
        [$s] = $guest->request('GET', $path);
        check("GET {$path} → 200", $s === 200);
    }
    [$s] = $guest->request('GET', '/unknown-route');
    check('неизвестный маршрут → 404', $s === 404);

    // ------------------------------------------------------------------ защита приватных маршрутов
    section('Защита маршрутов');
    [$s] = $guest->request('GET', '/favorites');
    check('GET /favorites без авторизации → 401', $s === 401);
    [$s] = $guest->request('POST', '/properties', ['title' => 'x']);
    check('POST /properties без авторизации → 401', $s === 401);
    [$s] = $guest->request('GET', '/admin/statistics');
    check('GET /admin/statistics без авторизации → 401', $s === 401);

    // ------------------------------------------------------------------ регистрация и вход
    section('Регистрация и авторизация');
    $email = 'test' . bin2hex(random_bytes(4)) . '@example.test';
    $newUser = new Client($base);
    [$s, $j] = $newUser->request('POST', '/auth/register', ['name' => 'Тест', 'email' => $email, 'password' => '123']);
    check('слабый пароль → 422', $s === 422 && isset($j['error']['fields']['password']));
    [$s, $j] = $newUser->request('POST', '/auth/register', ['name' => 'Тестовый Пользователь', 'email' => $email, 'password' => 'Password123', 'role' => 'admin']);
    check('регистрация → 201', $s === 201);
    check('роль из запроса игнорируется (всегда user)', ($j['data']['user']['role'] ?? '') === 'user');
    $newUser->csrf = $j['data']['csrf_token'] ?? null;
    [$s, $j] = $newUser->request('GET', '/auth/me');
    check('GET /auth/me возвращает пользователя по cookie', ($j['data']['user']['email'] ?? '') === $email);
    [$s] = $newUser->request('GET', '/admin/users');
    check('посетитель не имеет доступа к админ-панели → 403', $s === 403);
    [$s] = $newUser->request('POST', '/properties', ['title' => 'Попытка']);
    check('посетитель не может создавать объявления → 403', $s === 403);
    [$s] = $newUser->request('POST', '/auth/register', ['name' => 'Дубль', 'email' => $email, 'password' => 'Password123']);
    check('повторная регистрация email → 422', $s === 422);

    section('CSRF-защита');
    [$s] = $newUser->request('POST', '/favorites/1', null, [], false);
    check('изменяющий запрос без X-CSRF-Token → 419', $s === 419);
    [$s] = $newUser->request('POST', '/favorites/1', null, ['X-CSRF-Token: wrong'], false);
    check('неверный X-CSRF-Token → 419', $s === 419);

    section('Избранное');
    [$s, $j] = $newUser->request('POST', '/favorites/1');
    check('POST /favorites/1 → 201', $s === 201 && in_array(1, $j['data']['ids'] ?? [], true));
    [$s, $j] = $newUser->request('POST', '/favorites/sync', ['ids' => [2, 3, 34, 999999]]);
    check('синхронизация из localStorage (черновики и несуществующие отбрасываются)', $s === 200 && in_array(2, $j['data'], true) && !in_array(34, $j['data'], true) && !in_array(999999, $j['data'], true));
    [$s, $j] = $newUser->request('GET', '/favorites');
    check('GET /favorites → 3 объекта', $s === 200 && count($j['data']) === 3);
    [$s] = $newUser->request('DELETE', '/favorites/1');
    [, $j] = $newUser->request('GET', '/favorites/ids');
    check('DELETE /favorites/1 удаляет объект', $s === 200 && !in_array(1, $j['data'], true));

    section('Заявки на просмотр');
    $tomorrow = date('Y-m-d', strtotime('+1 day'));
    $payload = ['property_id' => 1, 'client_name' => 'Тестовый Пользователь', 'client_phone' => '+996 700 123 456', 'client_email' => $email, 'preferred_date' => $tomorrow, 'preferred_time' => '12:00', 'comment' => '<script>alert(1)</script>Позвоните заранее'];
    [$s, $j] = $newUser->request('POST', '/viewing-requests', array_merge($payload, ['preferred_date' => date('Y-m-d', strtotime('-1 day'))]));
    check('прошедшая дата → 422', $s === 422);
    [$s] = $newUser->request('POST', '/viewing-requests', array_merge($payload, ['property_id' => 27]));
    check('заявка на проданный объект → 409', $s === 409);
    [$s] = $newUser->request('POST', '/viewing-requests', array_merge($payload, ['preferred_time' => '23:30']));
    check('время вне рабочих часов → 422', $s === 422);
    [$s, $j] = $newUser->request('POST', '/viewing-requests', $payload);
    check('создание заявки → 201', $s === 201 && ($j['data']['status'] ?? '') === 'new');
    check('HTML-теги удаляются из комментария (XSS)', !str_contains($j['data']['comment'] ?? '<', '<'));
    $requestId = (int)($j['data']['id'] ?? 0);
    [$s] = $newUser->request('POST', '/viewing-requests', $payload);
    check('повторная активная заявка → 409', $s === 409);
    [$s] = $newUser->request('PATCH', "/viewing-requests/{$requestId}/status", ['status' => 'confirmed']);
    check('посетитель не может подтвердить заявку → 403', $s === 403);

    $realtor = new Client($base);
    [$s] = $realtor->login('realtor@estatehub.test', 'Realtor123!');
    check('вход риелтора → 200', $s === 200);
    [$s, $j] = $realtor->request('GET', '/viewing-requests?status=new');
    check('риелтор видит новую заявку по своему объекту', in_array($requestId, array_column($j['data'] ?? [], 'id'), true));
    [$s, $j] = $realtor->request('PATCH', "/viewing-requests/{$requestId}/status", ['status' => 'confirmed', 'scheduled_date' => $tomorrow, 'scheduled_time' => '15:30', 'realtor_comment' => 'Встретимся у входа']);
    check('риелтор подтверждает и переносит время', $s === 200 && str_contains((string)($j['data']['scheduled_at'] ?? ''), '15:30'));
    [, $j] = $newUser->request('GET', "/viewing-requests/{$requestId}");
    check('посетитель видит актуальный статус', ($j['data']['status'] ?? '') === 'confirmed');
    [, $j] = $newUser->request('GET', '/notifications');
    check('посетитель получил уведомление', ($j['meta']['unread'] ?? 0) > 0);
    [$s, $j] = $newUser->request('PATCH', "/viewing-requests/{$requestId}/cancel");
    check('посетитель отменяет заявку', $s === 200 && ($j['data']['status'] ?? '') === 'cancelled');
    [$s] = $newUser->request('PATCH', "/viewing-requests/{$requestId}/cancel");
    check('повторная отмена → 409', $s === 409);

    $other = new Client($base);
    $other->login('aigerim@estatehub.test', 'Realtor123!');
    [$s] = $other->request('GET', "/viewing-requests/{$requestId}");
    check('чужой риелтор не видит заявку → 403', $s === 403);

    section('Объявления риелтора');
    $property = [
        'title' => 'Тестовая квартира для автотеста', 'description' => 'Описание тестового объекта, созданного интеграционным тестом.',
        'property_type_id' => 1, 'district_id' => 1, 'deal_type' => 'sale', 'price' => 99000, 'currency' => 'USD',
        'address' => 'Бишкек, ул. Тестовая, 1', 'latitude' => 42.87, 'longitude' => 74.6, 'area_total' => 60, 'area_living' => 40,
        'rooms' => 2, 'floor' => 3, 'floors_total' => 9, 'renovation' => 'euro', 'furnished' => true, 'amenity_ids' => [1, 2],
        'images' => [['url' => 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1600', 'is_cover' => true]],
        'status' => 'published',
    ];
    [$s, $j] = $realtor->request('POST', '/properties', array_merge($property, ['floor' => 12]));
    check('этаж больше этажности → 422', $s === 422 && isset($j['error']['fields']['floor']));
    [$s, $j] = $realtor->request('POST', '/properties', $property);
    check('создание объявления → 201', $s === 201);
    check('риелтор не может опубликовать без модерации', in_array($j['data']['status'] ?? '', ['moderation'], true));
    $propertyId = (int)($j['data']['id'] ?? 0);
    [$s] = $guest->request('GET', "/properties/{$propertyId}");
    check('объявление на модерации скрыто от гостей', $s === 404);
    [$s] = $other->request('PUT', "/properties/{$propertyId}", ['price' => 1]);
    check('чужой риелтор не может редактировать → 403', $s === 403);
    [$s] = $other->request('DELETE', "/properties/{$propertyId}");
    check('чужой риелтор не может удалить → 403', $s === 403);
    [$s, $j] = $realtor->request('PUT', "/properties/{$propertyId}", ['price' => 101000, 'amenity_ids' => [1, 2, 3]]);
    check('редактирование цены и удобств', $s === 200 && (float)$j['data']['price'] === 101000.0 && count($j['data']['amenities']) === 3);
    [$s] = $realtor->request('PATCH', "/properties/{$propertyId}/status", ['status' => 'sold']);
    check('недопустимый переход статуса → 422', $s === 422);

    section('Администрирование');
    $admin = new Client($base);
    [$s] = $admin->login('admin@estatehub.test', 'Admin123!');
    check('вход администратора → 200', $s === 200);
    [$s, $j] = $admin->request('GET', '/admin/statistics');
    check('статистика платформы', $s === 200 && ($j['data']['totals']['users_total'] ?? 0) > 0 && count($j['data']['registrations']) === 6);
    [$s, $j] = $admin->request('PATCH', "/admin/properties/{$propertyId}/moderation", ['action' => 'reject']);
    check('отклонение без причины → 422', $s === 422);
    [$s, $j] = $admin->request('PATCH', "/admin/properties/{$propertyId}/moderation", ['action' => 'approve']);
    check('одобрение публикует объявление', $s === 200 && ($j['data']['status'] ?? '') === 'published');
    [$s] = $guest->request('GET', "/properties/{$propertyId}");
    check('опубликованное объявление доступно гостю', $s === 200);
    [$s, $j] = $realtor->request('PATCH', "/properties/{$propertyId}/status", ['status' => 'sold']);
    check('риелтор отмечает объект проданным', $s === 200 && ($j['data']['status'] ?? '') === 'sold');

    [, $j] = $newUser->request('GET', '/auth/me');
    $newUserId = (int)($j['data']['user']['id'] ?? 0);
    [$s] = $admin->request('PATCH', "/admin/users/{$newUserId}/status", ['status' => 'blocked']);
    check('блокировка пользователя', $s === 200);
    [, $j] = $newUser->request('GET', '/auth/me');
    check('заблокированный пользователь теряет сессию', ($j['data']['user'] ?? null) === null);
    $blocked = new Client($base);
    [$s] = $blocked->login($email, 'Password123');
    check('заблокированный пользователь не может войти → 403', $s === 403);
    [$s, $j] = $admin->request('PATCH', "/admin/users/{$newUserId}/role", ['role' => 'realtor']);
    check('назначение роли риелтора', $s === 200 && ($j['data']['role'] ?? '') === 'realtor');
    [, $j] = $admin->request('GET', '/auth/me');
    $adminId = (int)($j['data']['user']['id'] ?? 0);
    [$s] = $admin->request('PATCH', "/admin/users/{$adminId}/role", ['role' => 'user']);
    check('администратор не может понизить сам себя → 409', $s === 409);

    [$s, $j] = $admin->request('POST', '/admin/districts', ['name' => 'Тестовый район ' . bin2hex(random_bytes(2)), 'slug' => 'test-' . bin2hex(random_bytes(3))]);
    check('создание района', $s === 201);
    $districtId = (int)($j['data']['id'] ?? 0);
    [$s] = $admin->request('PUT', "/admin/districts/{$districtId}", ['is_active' => false]);
    check('редактирование района', $s === 200);
    [$s] = $admin->request('DELETE', "/admin/districts/{$districtId}");
    check('удаление неиспользуемого района', $s === 200);
    [$s] = $admin->request('DELETE', '/admin/districts/1');
    check('удаление используемого района → 409', $s === 409);

    section('Удаление тестовых данных');
    [$s] = $realtor->request('DELETE', "/properties/{$propertyId}");
    check('риелтор удаляет своё объявление', $s === 200);
    [$s] = $guest->request('GET', "/properties/{$propertyId}");
    check('удалённое объявление → 404', $s === 404);

    section('Ограничение попыток входа');
    $brute = new Client($base);
    $victim = 'nobody' . bin2hex(random_bytes(3)) . '@example.test';
    $codes = [];
    for ($i = 0; $i < 6; $i++) {
        [$codes[]] = $brute->login($victim, 'WrongPass1');
    }
    check('после 5 неудачных попыток → 429', end($codes) === 429, implode(',', $codes));

    [$s] = $realtor->request('POST', '/auth/logout');
    [, $j] = $realtor->request('GET', '/auth/me');
    check('выход завершает сессию', $s === 200 && ($j['data']['user'] ?? null) === null);
} catch (Throwable $e) {
    $failed++;
    echo "\n\033[31mОшибка: {$e->getMessage()}\033[0m\n";
}

echo "\nИтого: \033[32m{$passed} пройдено\033[0m, " . ($failed ? "\033[31m{$failed} с ошибками\033[0m" : '0 с ошибками') . "\n";
exit($failed > 0 ? 1 : 0);
