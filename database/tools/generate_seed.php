<?php
/**
 * Генератор демонстрационных данных database/seed.sql.
 * Детерминированный (фиксированный seed генератора), повторный запуск даёт тот же файл.
 *
 *   php database/tools/generate_seed.php > database/seed.sql
 */
declare(strict_types=1);

mt_srand(20260101);

const HASH_ADMIN   = '$2y$10$p0I92XQQKFbOEbZvzq7.u.wIIM15HZw7JqAicLM0dArR239DwlBwW'; // Admin123!
const HASH_REALTOR = '$2y$10$Ybn0fofUJa8ctvV8QmVeme1RGpMIi10K5iQ0UW.ihtECdusOaatdK'; // Realtor123!
const HASH_USER    = '$2y$10$SAcVT/2JpJAw4qrXJG19Xe0IM5d/6NS8y7DxU8nw6vKHs3nunHU3.'; // User123!

function q(?string $v): string
{
    if ($v === null) return 'NULL';
    return "'" . str_replace(["\\", "'"], ["\\\\", "''"], $v) . "'";
}
function n(int|float|null $v): string { return $v === null ? 'NULL' : (string)$v; }
function img(string $id, int $w = 1600): string
{
    return "https://images.unsplash.com/photo-{$id}?auto=format&fit=crop&w={$w}&q=80";
}
function pick(array $a) { return $a[mt_rand(0, count($a) - 1)]; }
function ago(int $days, int $hours = 0): string
{
    return "NOW() - INTERVAL " . ($days * 24 + $hours) . " HOUR";
}

$out = [];
$out[] = "-- =====================================================================";
$out[] = "-- EstateHub — демонстрационные данные";
$out[] = "-- Сгенерировано database/tools/generate_seed.php";
$out[] = "-- Пароли: admin — Admin123!, риелторы — Realtor123!, посетители — User123!";
$out[] = "-- Фотографии: Unsplash (https://unsplash.com/license), подключаются по URL.";
$out[] = "-- Отзывы помечены is_demo = 1 и являются демонстрационными.";
$out[] = "-- =====================================================================";
$out[] = "SET NAMES utf8mb4;";
$out[] = "USE estatehub;";
$out[] = "SET FOREIGN_KEY_CHECKS = 0;";
foreach (['login_attempts','contact_messages','reviews','notifications','property_views','viewing_requests','favorites','property_amenities','property_images','properties','amenities','districts','property_types','realtor_profiles','users','roles','settings'] as $t) {
    $out[] = "TRUNCATE TABLE {$t};";
}
$out[] = "SET FOREIGN_KEY_CHECKS = 1;";
$out[] = "";

// ---------------------------------------------------------------- roles
$out[] = "INSERT INTO roles (id, slug, name) VALUES (1,'admin','Администратор'),(2,'realtor','Риелтор'),(3,'user','Посетитель');";
$out[] = "";

// ---------------------------------------------------------------- settings
$out[] = "INSERT INTO settings (setting_key, setting_value) VALUES
  ('usd_rate','87.50'),
  ('site_phone','+996 (312) 98-76-54'),
  ('site_email','hello@estatehub.test'),
  ('site_address','Бишкек, проспект Чуй, 155, офис 402'),
  ('working_hours','Пн–Сб, 9:00–19:00'),
  ('moderation_required','1');";
$out[] = "";

// ---------------------------------------------------------------- users
$avatars = [
    'm' => ['1507003211169-0a1dd7228f2d','1500648767791-00dcc994a43e','1472099645785-5658abf4ff4e','1506794778202-cad84cf45f1d','1560250097-0b93528c311a'],
    'f' => ['1494790108377-be9c29b29330','1438761681033-6461ffad8d80','1534528741775-53994a69daeb','1544005313-94ddf0286df2','1573496359142-b8d87734a5a2'],
];
$users = [];
$users[] = [1, 1, 'Айбек Сыдыков', 'admin@estatehub.test', '+996 700 100 001', HASH_ADMIN, null, 200];

$realtors = [
    ['Нурлан Абдыкадыров', 'realtor@estatehub.test', 'm', 0, 'Ведущий риелтор', 'Новостройки и квартиры бизнес-класса', 'Русский, кыргызский, английский', 9, 148,
        'Помогаю семьям и инвесторам выбрать квартиру в новых жилых комплексах Бишкека. Проверяю застройщика, документы и юридическую чистоту сделки.'],
    ['Айгерим Токтогулова', 'aigerim@estatehub.test', 'f', 0, 'Старший риелтор', 'Частные дома и таунхаусы', 'Русский, кыргызский', 11, 203,
        'Специализируюсь на частных домах в южной части города и предгорьях. Знаю каждую улицу Кок-Жара и Асанбая.'],
    ['Тимур Исаев', 'timur@estatehub.test', 'm', 1, 'Риелтор', 'Аренда квартир', 'Русский, английский', 5, 96,
        'Подбираю квартиры в аренду для семей, студентов и сотрудников международных компаний. Работаю быстро и прозрачно.'],
    ['Мээрим Жолдошева', 'meerim@estatehub.test', 'f', 1, 'Риелтор', 'Вторичное жильё', 'Русский, кыргызский, турецкий', 7, 121,
        'Продаю и покупаю квартиры на вторичном рынке. Помогаю с ипотекой и оценкой стоимости.'],
    ['Данияр Мамбетов', 'daniyar@estatehub.test', 'm', 2, 'Руководитель коммерческого отдела', 'Коммерческая недвижимость и офисы', 'Русский, английский, китайский', 14, 176,
        'Сопровождаю сделки с коммерческой недвижимостью: офисы, торговые помещения, склады. Консультирую по доходности объектов.'],
    ['Алина Ким', 'alina@estatehub.test', 'f', 2, 'Риелтор', 'Земельные участки', 'Русский, корейский', 6, 74,
        'Подбираю земельные участки под строительство дома и бизнеса. Проверяю целевое назначение и подключение коммуникаций.'],
    ['Бакыт Осмонов', 'bakyt@estatehub.test', 'm', 3, 'Риелтор', 'Квартиры в центре', 'Русский, кыргызский', 8, 112,
        'Работаю с квартирами в центре и в районе Филармонии. Хорошо знаю старый фонд и сталинские дома.'],
    ['Жанна Бейшенова', 'zhanna@estatehub.test', 'f', 3, 'Риелтор-консультант', 'Элитная недвижимость', 'Русский, английский, французский', 10, 89,
        'Сопровождаю сделки с элитной недвижимостью: пентхаусы, дома в закрытых посёлках, апартаменты с видом на горы.'],
];
$realtorIds = [];
foreach ($realtors as $i => $r) {
    $id = 2 + $i;
    $realtorIds[] = $id;
    $users[] = [$id, 2, $r[0], $r[1], sprintf('+996 555 %03d %03d', 200 + $i * 7, 410 + $i * 11), HASH_REALTOR, img($avatars[$r[2]][$r[3]], 600), 380 - $i * 9];
}
$visitors = [
    ['Эльмира Садыкова', 'user@estatehub.test'],
    ['Азамат Турдубаев', 'azamat@example.test'],
    ['Гульнара Асанова', 'gulnara@example.test'],
    ['Руслан Ибраимов', 'ruslan@example.test'],
    ['Камила Абдраимова', 'kamila@example.test'],
    ['Эрлан Касымов', 'erlan@example.test'],
    ['Асель Мураталиева', 'asel@example.test'],
    ['Максат Шаршеев', 'maksat@example.test'],
    ['Айзада Кадырова', 'aizada@example.test'],
    ['Олег Волков', 'oleg@example.test'],
];
$visitorIds = [];
$registrationDays = [170, 152, 131, 118, 96, 74, 58, 33, 19, 6];
foreach ($visitors as $i => $v) {
    $id = 10 + $i;
    $visitorIds[] = $id;
    $users[] = [$id, 3, $v[0], $v[1], sprintf('+996 707 %03d %03d', 310 + $i * 13, 120 + $i * 17), HASH_USER, null, $registrationDays[$i]];
}
$rows = [];
foreach ($users as $u) {
    $rows[] = sprintf("(%d,%d,%s,%s,%s,%s,%s,'active',%s,%s)", $u[0], $u[1], q($u[2]), q($u[3]), q($u[4]), q($u[5]), q($u[6]), ago(max(0, (int)($u[7] / 20)), 3), ago($u[7]));
}
$out[] = "INSERT INTO users (id, role_id, name, email, phone, password_hash, avatar_url, status, last_login_at, created_at) VALUES\n  " . implode(",\n  ", $rows) . ";";
$out[] = "";

$rows = [];
foreach ($realtors as $i => $r) {
    $tg = '@' . explode('@', $r[1])[0] . '_estate';
    $rows[] = sprintf("(%d,%s,%s,%d,%s,%s,%s,%s,%d)", 2 + $i, q($r[4]), q($r[9]), $r[7], q($r[5]), q($r[6]), q(sprintf('+996 555 %03d %03d', 200 + $i * 7, 410 + $i * 11)), q($tg), $r[8]);
}
$out[] = "INSERT INTO realtor_profiles (user_id, position, bio, experience_years, specialization, languages, whatsapp, telegram, deals_count) VALUES\n  " . implode(",\n  ", $rows) . ";";
$out[] = "";

// ---------------------------------------------------------------- property types
$types = [
    1 => ['apartments', 'Квартиры', 'Вторичный рынок и готовое жильё', 'building-2', '1502672260266-1c1ef2d93688'],
    2 => ['houses', 'Частные дома', 'Дома, коттеджи и таунхаусы', 'home', '1568605114967-8130f3a36994'],
    3 => ['new-buildings', 'Новостройки', 'Квартиры в строящихся и сданных ЖК', 'building', '1545324418-cc1a3fa10c00'],
    4 => ['commercial', 'Коммерческая недвижимость', 'Торговые помещения, кафе, склады', 'store', '1441986300917-64674bd600d8'],
    5 => ['land', 'Земельные участки', 'Участки под ИЖС и бизнес', 'trees', '1500382017468-9049fed747ef'],
    6 => ['offices', 'Офисы', 'Офисы и бизнес-центры', 'briefcase', '1497366216548-37526070297c'],
];
$rows = [];
foreach ($types as $id => $t) {
    $rows[] = sprintf("(%d,%s,%s,%s,%s,%s,%d)", $id, q($t[0]), q($t[1]), q($t[2]), q($t[3]), q(img($t[4], 1200)), $id);
}
$out[] = "INSERT INTO property_types (id, slug, name, description, icon, image_url, sort_order) VALUES\n  " . implode(",\n  ", $rows) . ";";
$out[] = "";

// ---------------------------------------------------------------- districts
$districts = [
    1 => ['center', 'Центр', 'Деловая и культурная жизнь города: площадь Ала-Тоо, проспект Чуй, бульвар Эркиндик.', '1477959858617-67f85cf4f1df', 42.8765, 74.6040, ['ул. Киевская', 'пр. Чуй', 'ул. Токтогула', 'бул. Эркиндик', 'ул. Исанова', 'ул. Московская']],
    2 => ['asanbai', 'Асанбай', 'Тихий зелёный район у подножия гор с видом на Ала-Тоо и развитой инфраструктурой.', '1449844908441-8829872d2607', 42.8240, 74.6260, ['мкр. Асанбай', 'ул. Ахунбаева', 'ул. Аль-Фараби']],
    3 => ['jal', 'Джал', 'Популярный жилой массив юго-запада с новыми комплексами и школами.', '1460317442991-0ec209397118', 42.8300, 74.5650, ['мкр. Джал-23', 'мкр. Джал-29', 'ул. Мурманская', 'ул. Байтик Баатыра']],
    4 => ['alamedin', 'Аламедин', 'Восточная часть города вдоль реки Аламедин — тишина, парки и доступные цены.', '1480074568708-e7b720bb3f09', 42.8650, 74.6500, ['мкр. Аламедин-1', 'ул. Шабдан Баатыра', 'ул. Ден Сяопина']],
    5 => ['south', 'Южные микрорайоны', 'Микрорайоны 7–12 — плотная застройка, транспорт и всё необходимое рядом.', '1486406146926-c627a92ad1ab', 42.8390, 74.6020, ['мкр. 10', 'мкр. 11', 'мкр. 12', 'мкр. 8', 'ул. Юнусалиева']],
    6 => ['philharmonic', 'Район Филармонии', 'Престижный центр с театрами, Дубовым парком и лучшими ресторанами города.', '1449824913935-59a10b8d2000', 42.8710, 74.5880, ['ул. Белинская', 'ул. Раззакова', 'пр. Манаса', 'ул. Абдрахманова']],
    7 => ['vostok-5', 'Восток-5', 'Спокойный спальный район с рынками, школами и удобным выездом из города.', '1494526585095-c41746248156', 42.8350, 74.6450, ['мкр. Восток-5', 'ул. Малдыбаева']],
    8 => ['kok-zhar', 'Кок-Жар', 'Район частных домов и коттеджных посёлков в южной части Бишкека.', '1500530855697-b586d89ba3ee', 42.8150, 74.5950, ['ж/м Кок-Жар', 'ул. Панфилова', 'ул. Ата-Журт']],
];
$rows = [];
foreach ($districts as $id => $d) {
    $rows[] = sprintf("(%d,%s,%s,%s,%s,%s,%s,%d)", $id, q($d[0]), q($d[1]), q($d[2]), q(img($d[3], 1200)), n($d[4]), n($d[5]), $id);
}
$out[] = "INSERT INTO districts (id, slug, name, description, image_url, latitude, longitude, sort_order) VALUES\n  " . implode(",\n  ", $rows) . ";";
$out[] = "";

// ---------------------------------------------------------------- amenities
$amenities = [
    1 => ['parking', 'Парковка', 'car'], 2 => ['elevator', 'Лифт', 'arrow-up-down'], 3 => ['balcony', 'Балкон', 'door-open'],
    4 => ['air-conditioning', 'Кондиционер', 'snowflake'], 5 => ['internet', 'Интернет', 'wifi'], 6 => ['security', 'Охрана', 'shield-check'],
    7 => ['cctv', 'Видеонаблюдение', 'cctv'], 8 => ['playground', 'Детская площадка', 'baby'], 9 => ['gym', 'Фитнес-зал', 'dumbbell'],
    10 => ['pool', 'Бассейн', 'waves'], 11 => ['garden', 'Сад', 'flower-2'], 12 => ['heating', 'Автономное отопление', 'flame'],
    13 => ['mountain-view', 'Вид на горы', 'mountain'], 14 => ['storage', 'Кладовая', 'package'], 15 => ['appliances', 'Бытовая техника', 'refrigerator'],
    16 => ['concierge', 'Консьерж', 'concierge-bell'],
];
$rows = [];
foreach ($amenities as $id => $a) {
    $rows[] = sprintf("(%d,%s,%s,%s)", $id, q($a[0]), q($a[1]), q($a[2]));
}
$out[] = "INSERT INTO amenities (id, slug, name, icon) VALUES\n  " . implode(",\n  ", $rows) . ";";
$out[] = "";

// ---------------------------------------------------------------- properties
$photos = [
    'exterior_apartment' => ['1545324418-cc1a3fa10c00', '1460317442991-0ec209397118', '1515263487990-61b07816b324', '1574362848149-11496d93a7c7', '1567496898669-ee935f5f647a', '1512917774080-9991f1c4c750'],
    'interior' => ['1502672260266-1c1ef2d93688', '1522708323590-d24dbb6b0267', '1560448204-e02f11c3d0e2', '1493809842364-78817add7ffb', '1484154218962-a197022b5858', '1505691938895-1758d7feb511', '1554995207-c18c203602cb', '1586023492125-27b2c045efd7', '1616594039964-ae9021a400a0', '1618221195710-dd6b41faaea6', '1616486338812-3dadae4b4ace', '1560185007-cde436f6a4d0', '1560185893-a55cbc8c57e8', '1600210492486-724fe5c67fb0'],
    'kitchen' => ['1556912173-3bb406ef7e77', '1556909114-f6e7ad7d3136', '1600489000022-c2086d79f9d4', '1484154218962-a197022b5858'],
    'bedroom' => ['1505691938895-1758d7feb511', '1540518614846-7eded433c457', '1522771739844-6a9f6d5f14af', '1616594039964-ae9021a400a0'],
    'house' => ['1600596542815-ffad4c1539a9', '1600585154340-be6161a56a0c', '1564013799919-ab600027ffc6', '1570129477492-45c003edd2be', '1580587771525-78b9dba3b914', '1613490493576-7fde63acd811', '1613977257363-707ba9348227', '1605276374104-dee2a0ed3cd6', '1568605114967-8130f3a36994', '1576941089067-2de3c901e126', '1599809275671-b5942cabc7a2'],
    'house_interior' => ['1600607687939-ce8a6c25118c', '1600566753190-17f0baa2a6c3', '1600047509807-ba8f99d2cdde', '1600573472550-8090b5e0745e', '1600210492486-724fe5c67fb0'],
    'office' => ['1497366216548-37526070297c', '1497366811353-6870744d04b2', '1497215728101-856f4ea42174', '1524758631624-e2822e304c36', '1504384308090-c894fdcc538d'],
    'commercial' => ['1441986300917-64674bd600d8', '1555396273-367ea4eb4db5', '1604719312566-8912e9227c6a', '1517248135467-4c7edcad34c4'],
    'land' => ['1500382017468-9049fed747ef', '1500530855697-b586d89ba3ee', '1464822759023-fed622ff2c3b', '1506905925346-21bda4d32df4'],
];

/** Шаблоны объектов: [type, deal, district, title, rooms, area, floor, floors, building, year, renovation, furnished, price, currency, status, featured, realtorIdx] */
$P = [
    [3, 'sale', 1, 'Трёхкомнатная квартира в ЖК «Ала-Тоо Резиденс»', 3, 112, 9, 16, 'monolith', 2024, 'euro', 1, 168000, 'USD', 'published', 1, 0],
    [1, 'sale', 6, 'Сталинка с высокими потолками у Филармонии', 3, 96, 3, 4, 'brick', 1956, 'designer', 1, 145000, 'USD', 'published', 1, 6],
    [1, 'rent', 1, 'Светлая двухкомнатная квартира на Киевской', 2, 64, 5, 9, 'brick', 2008, 'euro', 1, 55000, 'KGS', 'published', 0, 2],
    [2, 'sale', 8, 'Дом с садом и террасой в Кок-Жаре', 5, 280, null, 2, 'brick', 2019, 'designer', 0, 395000, 'USD', 'published', 1, 1],
    [3, 'sale', 3, 'Двухкомнатная квартира в новом ЖК на Джале', 2, 72, 7, 12, 'monolith', 2025, 'rough', 0, 74000, 'USD', 'published', 0, 0],
    [6, 'rent', 1, 'Офис класса B+ на проспекте Чуй', null, 140, 4, 8, 'monolith', 2015, 'euro', 1, 210000, 'KGS', 'published', 0, 4],
    [4, 'sale', 5, 'Торговое помещение на первой линии в 11 мкр', null, 186, 1, 9, 'panel', 1989, 'cosmetic', 0, 260000, 'USD', 'published', 0, 4],
    [5, 'sale', 2, 'Участок 8 соток с видом на горы в Асанбае', null, 800, null, null, null, null, 'none', 0, 92000, 'USD', 'published', 0, 5],
    [1, 'sale', 5, 'Однокомнатная квартира в 12 микрорайоне', 1, 38, 6, 9, 'panel', 1987, 'cosmetic', 1, 52000, 'USD', 'published', 0, 3],
    [2, 'rent', 2, 'Таунхаус с камином в Асанбае', 4, 190, null, 3, 'brick', 2021, 'euro', 1, 180000, 'KGS', 'published', 1, 1],
    [1, 'rent', 5, 'Уютная однокомнатная квартира рядом с ТЦ «Бишкек Парк»', 1, 42, 3, 9, 'brick', 2002, 'cosmetic', 1, 38000, 'KGS', 'published', 0, 2],
    [3, 'sale', 7, 'Однокомнатная квартира в ЖК бизнес-класса на Востоке-5', 1, 48, 10, 14, 'monolith', 2025, 'euro', 0, 61000, 'USD', 'published', 0, 0],

    [1, 'sale', 1, 'Четырёхкомнатная квартира с панорамными окнами', 4, 154, 12, 14, 'monolith', 2018, 'designer', 1, 255000, 'USD', 'published', 1, 7],
    [6, 'sale', 6, 'Офис в бизнес-центре у Дубового парка', null, 92, 6, 10, 'monolith', 2017, 'euro', 1, 138000, 'USD', 'published', 0, 4],
    [5, 'sale', 8, 'Участок 12 соток под строительство в Кок-Жаре', null, 1200, null, null, null, null, 'none', 0, 118000, 'USD', 'published', 0, 5],
    [2, 'sale', 4, 'Кирпичный дом у реки Аламедин', 4, 165, null, 1, 'brick', 2011, 'cosmetic', 0, 158000, 'USD', 'published', 0, 1],
    [1, 'rent', 6, 'Квартира-студия в районе Филармонии', 1, 34, 2, 5, 'brick', 1974, 'designer', 1, 42000, 'KGS', 'published', 0, 6],
    [3, 'sale', 2, 'Пентхаус с террасой и видом на горы', 4, 210, 15, 15, 'monolith', 2025, 'designer', 1, 420000, 'USD', 'published', 1, 7],
    [4, 'rent', 1, 'Помещение под кафе на бульваре Эркиндик', null, 120, 1, 5, 'brick', 1968, 'euro', 0, 320000, 'KGS', 'published', 0, 4],
    [1, 'sale', 3, 'Трёхкомнатная квартира с ремонтом на Джале', 3, 88, 4, 9, 'panel', 1992, 'euro', 1, 98000, 'USD', 'published', 0, 3],
    [1, 'rent', 7, 'Двухкомнатная квартира для семьи на Востоке-5', 2, 58, 2, 5, 'panel', 1985, 'cosmetic', 1, 35000, 'KGS', 'published', 0, 2],
    [2, 'sale', 2, 'Современный дом в закрытом посёлке', 6, 340, null, 2, 'monolith', 2023, 'designer', 1, 590000, 'USD', 'reserved', 1, 7],
    [3, 'sale', 5, 'Трёхкомнатная квартира в ЖК у парка Ататюрк', 3, 98, 8, 12, 'monolith', 2026, 'rough', 0, 103000, 'USD', 'published', 0, 0],
    [6, 'rent', 5, 'Небольшой офис рядом с метро-остановкой', null, 46, 2, 9, 'panel', 1990, 'cosmetic', 1, 48000, 'KGS', 'published', 0, 4],
    [1, 'sale', 4, 'Двухкомнатная квартира в Аламедине-1', 2, 52, 5, 5, 'panel', 1979, 'cosmetic', 0, 59000, 'USD', 'published', 0, 3],
    [5, 'sale', 4, 'Коммерческий участок 20 соток на Ден Сяопина', null, 2000, null, null, null, null, 'none', 0, 210000, 'USD', 'published', 0, 5],
    [1, 'sale', 6, 'Двухкомнатная квартира с видом на Дубовый парк', 2, 70, 7, 9, 'brick', 2005, 'euro', 1, 112000, 'USD', 'sold', 0, 6],
    [1, 'rent', 1, 'Трёхкомнатная квартира с мебелью в Золотом квадрате', 3, 105, 6, 10, 'monolith', 2016, 'designer', 1, 120000, 'KGS', 'rented', 0, 2],
    [2, 'rent', 8, 'Дом для большой семьи с бассейном', 5, 260, null, 2, 'brick', 2017, 'euro', 1, 250000, 'KGS', 'published', 0, 1],
    [3, 'sale', 3, 'Однокомнатная квартира в ЖК комфорт-класса', 1, 44, 3, 12, 'monolith', 2026, 'rough', 0, 49000, 'USD', 'published', 0, 0],
    [4, 'sale', 7, 'Складское помещение с офисом', null, 420, 1, 1, 'block', 2009, 'cosmetic', 0, 175000, 'USD', 'published', 0, 4],
    [1, 'sale', 5, 'Четырёхкомнатная квартира в 10 микрорайоне', 4, 92, 2, 9, 'panel', 1988, 'cosmetic', 0, 96000, 'USD', 'moderation', 0, 3],
    [3, 'sale', 1, 'Двухкомнатная квартира в клубном доме', 2, 78, 4, 7, 'monolith', 2026, 'euro', 0, 135000, 'USD', 'moderation', 0, 0],
    [1, 'rent', 3, 'Однокомнатная квартира на Джале для студента', 1, 36, 8, 9, 'panel', 1991, 'cosmetic', 1, 30000, 'KGS', 'draft', 0, 0],
    [6, 'rent', 6, 'Представительский офис на Раззакова', null, 210, 3, 6, 'brick', 2012, 'designer', 1, 380000, 'KGS', 'rejected', 0, 4],
    [2, 'sale', 7, 'Полдома с отдельным входом на Востоке-5', 3, 110, null, 1, 'brick', 1998, 'cosmetic', 0, 85000, 'USD', 'archived', 0, 1],
    [1, 'sale', 2, 'Двухкомнатная квартира у подножия гор', 2, 68, 5, 10, 'monolith', 2020, 'euro', 1, 89000, 'USD', 'published', 0, 0],
];

$typeNames = [1 => 'квартира', 2 => 'дом', 3 => 'квартира в новостройке', 4 => 'коммерческое помещение', 5 => 'земельный участок', 6 => 'офис'];
$renovationText = ['none' => 'без отделки', 'rough' => 'с черновой отделкой', 'cosmetic' => 'с косметическим ремонтом', 'euro' => 'с качественным евроремонтом', 'designer' => 'с дизайнерским ремонтом'];

$descIntro = [
    1 => ['Продуманная планировка, большие окна и тихий двор.', 'Квартира в хорошо обслуживаемом доме с ответственными соседями.', 'Светлые комнаты, раздельный санузел и вместительная кухня.'],
    2 => ['Просторный дом на ухоженном участке с садом и местом для отдыха.', 'Дом построен по индивидуальному проекту с использованием качественных материалов.', 'Тёплый и светлый дом, рассчитанный на круглогодичное проживание.'],
    3 => ['Новый жилой комплекс с закрытой территорией и подземным паркингом.', 'Комплекс от надёжного застройщика, документы проверены нашими юристами.', 'Современный дом с высокими потолками и панорамным остеклением.'],
    4 => ['Помещение с высоким пешеходным трафиком и отдельным входом с улицы.', 'Подходит под магазин, кафе, салон или шоурум.', 'Удобный подъезд для грузового транспорта и парковка для клиентов.'],
    5 => ['Ровный участок правильной формы, все документы в порядке.', 'Электричество и вода по границе участка, газ — в 50 метрах.', 'Тихая улица, асфальтированный подъезд, соседи уже построились.'],
    6 => ['Открытая планировка с возможностью зонирования под ваши задачи.', 'Офис готов к работе: мебель, кухня, переговорная.', 'Круглосуточный доступ, охрана и ресепшен на первом этаже.'],
];
$descOutro = [
    'Рядом школы, детские сады, супермаркеты и остановки общественного транспорта.',
    'В шаговой доступности парк, кофейни и фитнес-клуб.',
    'Чистая история объекта, один собственник, готовы к быстрой сделке.',
    'Возможен показ в удобное для вас время, в том числе в выходные.',
    'Объект проверен юристом агентства, все документы подготовлены к сделке.',
];

$amenityPools = [
    1 => [1, 2, 3, 4, 5, 8, 12, 14, 15, 13],
    2 => [1, 4, 5, 6, 7, 10, 11, 12, 13, 15],
    3 => [1, 2, 3, 5, 6, 7, 8, 9, 13, 14, 16],
    4 => [1, 4, 5, 6, 7, 12],
    5 => [11, 13],
    6 => [1, 2, 4, 5, 6, 7, 16],
];

$propRows = [];
$imgRows = [];
$amRows = [];
$propMeta = [];
foreach ($P as $i => $p) {
    [$type, $deal, $district, $title, $rooms, $area, $floor, $floors, $building, $year, $reno, $furn, $price, $cur, $status, $featured, $rIdx] = $p;
    $id = $i + 1;
    $d = $districts[$district];
    $street = pick($d[6]);
    $house = mt_rand(1, 180);
    $address = "Бишкек, {$street}, " . ($type === 5 ? 'участок ' : '') . $house;
    $lat = round($d[4] + (mt_rand(-180, 180) / 10000), 7);
    $lng = round($d[5] + (mt_rand(-220, 220) / 10000), 7);
    $living = $rooms ? round($area * (0.55 + mt_rand(0, 10) / 100), 1) : null;
    $tn = $typeNames[$type];
    $dealText = $deal === 'sale' ? 'Продаётся' : 'Сдаётся в аренду';
    $desc = "{$dealText} {$tn} в районе «{$d[1]}» {$renovationText[$reno]}. " . pick($descIntro[$type]) . "\n\n";
    if ($rooms) {
        $desc .= "Общая площадь {$area} м², комнат: {$rooms}" . ($floor ? ", этаж {$floor} из {$floors}" : '') . ". ";
    } else {
        $desc .= "Площадь {$area} м². ";
    }
    if ($furn) $desc .= 'Остаётся мебель и бытовая техника. ';
    if ($deal === 'rent') $desc .= 'Стоимость указана за месяц, коммунальные услуги оплачиваются отдельно. ';
    $desc .= "\n\n" . pick($descOutro) . ' ' . pick($descOutro);

    $daysAgo = 2 + $i * 4 + mt_rand(0, 3);
    $publishedAt = in_array($status, ['published', 'reserved', 'sold', 'rented', 'archived'], true) ? ago($daysAgo - 1) : 'NULL';
    $moder = $status === 'rejected' ? q('Уточните фактическую площадь и добавьте фотографии фасада здания.') : 'NULL';
    $realtorId = $realtorIds[$rIdx];
    $propRows[] = sprintf(
        "(%d,%d,%d,%d,%s,%s,'%s',%s,'%s',%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,'%s',%d,'%s',%s,%d,%s,%s)",
        $id, $realtorId, $type, $district, q($title), q($desc), $deal, number_format($price, 2, '.', ''), $cur, q($address),
        n($lat), n($lng), n($area), n($living), n($rooms), n($floor), n($floors), $building ? q($building) : 'NULL', n($year), $reno, $furn,
        $status, $moder, $featured, $publishedAt, ago($daysAgo)
    );
    $propMeta[$id] = ['status' => $status, 'realtor' => $realtorId, 'type' => $type, 'daysAgo' => $daysAgo];

    // фотографии
    $set = match ($type) {
        1, 3 => [pick($photos['exterior_apartment']), pick($photos['interior']), pick($photos['kitchen']), pick($photos['bedroom']), pick($photos['interior'])],
        2 => [pick($photos['house']), pick($photos['house_interior']), pick($photos['kitchen']), pick($photos['bedroom']), pick($photos['house'])],
        4 => [pick($photos['commercial']), pick($photos['commercial']), pick($photos['office'])],
        5 => [pick($photos['land']), pick($photos['land'])],
        6 => [pick($photos['office']), pick($photos['office']), pick($photos['office'])],
    };
    // первая фотография для объекта — по кругу из пула, чтобы обложки различались
    $coverPool = match ($type) {
        1, 3 => array_merge($photos['exterior_apartment'], $photos['interior']),
        2 => $photos['house'], 4 => $photos['commercial'], 5 => $photos['land'], 6 => $photos['office'],
    };
    $set[0] = $coverPool[$i % count($coverPool)];
    $set = array_values(array_unique($set));
    foreach ($set as $k => $photo) {
        $imgRows[] = sprintf("(%d,%s,%d,%d)", $id, q(img($photo)), $k === 0 ? 1 : 0, $k);
    }
    // удобства
    $pool = $amenityPools[$type];
    shuffle($pool);
    foreach (array_slice($pool, 0, min(count($pool), mt_rand(3, 7))) as $am) {
        $amRows[] = "({$id},{$am})";
    }
}
$out[] = "INSERT INTO properties (id, realtor_id, property_type_id, district_id, title, description, deal_type, price, currency, address, latitude, longitude, area_total, area_living, rooms, floor, floors_total, building_type, year_built, renovation, furnished, status, moderation_comment, is_featured, published_at, created_at) VALUES\n  " . implode(",\n  ", $propRows) . ";";
$out[] = "";
$out[] = "INSERT INTO property_images (property_id, url, is_cover, sort_order) VALUES\n  " . implode(",\n  ", $imgRows) . ";";
$out[] = "";
$out[] = "INSERT INTO property_amenities (property_id, amenity_id) VALUES\n  " . implode(",\n  ", $amRows) . ";";
$out[] = "";

// ---------------------------------------------------------------- views
$publicIds = array_keys(array_filter($propMeta, fn($m) => in_array($m['status'], ['published', 'reserved', 'sold', 'rented'], true)));
$viewRows = [];
foreach ($publicIds as $pid) {
    $count = mt_rand(8, 40) + ($P[$pid - 1][15] ? 25 : 0);
    for ($k = 0; $k < $count; $k++) {
        $daysBack = mt_rand(0, min(45, $propMeta[$pid]['daysAgo']));
        $uid = mt_rand(0, 4) === 0 ? $visitorIds[mt_rand(0, 9)] : null;
        $hash = hash('sha256', "visitor-{$pid}-{$k}");
        $viewRows[] = sprintf("(%d,%s,'%s',%s)", $pid, n($uid), $hash, ago($daysBack, mt_rand(0, 20)));
    }
}
foreach (array_chunk($viewRows, 300) as $chunk) {
    $out[] = "INSERT INTO property_views (property_id, user_id, visitor_hash, viewed_at) VALUES\n  " . implode(",\n  ", $chunk) . ";";
}
$out[] = "UPDATE properties p SET views_count = (SELECT COUNT(*) FROM property_views v WHERE v.property_id = p.id);";
$out[] = "";

// ---------------------------------------------------------------- favorites
$favRows = [];
$favPairs = [[10, 1], [10, 4], [10, 13], [10, 18], [10, 2], [11, 3], [11, 10], [12, 1], [12, 5], [13, 8], [14, 13], [15, 4], [16, 18], [17, 9], [18, 6], [19, 12]];
foreach ($favPairs as [$u, $pid]) {
    $favRows[] = "({$u},{$pid}," . ago(mt_rand(1, 20)) . ")";
}
$out[] = "INSERT INTO favorites (user_id, property_id, created_at) VALUES\n  " . implode(",\n  ", $favRows) . ";";
$out[] = "";

// ---------------------------------------------------------------- viewing requests
// [property, user, status, dateOffsetDays, time, createdDaysAgo, comment, realtorComment]
$vr = [
    [1, 10, 'confirmed', 2, '11:00', 3, 'Интересует возможность рассрочки.', 'Жду вас у главного входа ЖК.'],
    [4, 10, 'new', 4, '15:30', 0, 'Хотели бы посмотреть дом всей семьёй.', null],
    [13, 10, 'completed', -6, '12:00', 10, null, 'Показ состоялся, клиент думает.'],
    [2, 10, 'cancelled', 1, '18:00', 5, 'Можно вечером?', null],
    [3, 11, 'in_review', 3, '10:30', 1, 'Рассматриваю долгосрочную аренду.', null],
    [10, 11, 'new', 5, '17:00', 0, null, null],
    [1, 12, 'new', 6, '14:00', 0, 'Есть ли парковочное место?', null],
    [5, 12, 'rejected', 2, '09:00', 4, null, 'Объект временно недоступен для показа в это время, предложим другое.'],
    [8, 13, 'confirmed', 7, '16:00', 2, 'Интересует подключение газа.', 'Покажу участок и границы.'],
    [6, 14, 'confirmed', 1, '11:30', 3, 'Нужен офис на 12 сотрудников.', null],
    [13, 14, 'new', 8, '13:00', 0, null, null],
    [18, 15, 'in_review', 4, '12:30', 1, 'Интересует пентхаус, рассматриваю покупку в ипотеку.', null],
    [9, 16, 'completed', -12, '10:00', 15, null, null],
    [11, 17, 'confirmed', 3, '19:00', 2, 'Удобно после работы.', null],
    [16, 18, 'new', 9, '10:00', 0, null, null],
    [20, 19, 'completed', -3, '15:00', 6, null, 'Клиент готов вносить задаток.'],
    [14, 12, 'in_review', 5, '11:00', 1, null, null],
    [7, 13, 'new', 6, '12:00', 0, 'Хочу открыть магазин.', null],
    [37, 15, 'confirmed', 2, '17:30', 1, null, null],
    [21, 16, 'cancelled', 4, '14:30', 3, null, null],
    [12, 17, 'new', 3, '16:30', 0, null, null],
    [24, 11, 'completed', -20, '11:00', 24, null, null],
];
$vrRows = [];
foreach ($vr as [$pid, $uid, $status, $offset, $time, $created, $comment, $rc]) {
    $user = $users[array_search($uid, array_column($users, 0), true)];
    $date = "CURDATE() + INTERVAL {$offset} DAY";
    $scheduled = in_array($status, ['confirmed', 'completed'], true) ? "TIMESTAMP(CURDATE() + INTERVAL {$offset} DAY, '{$time}:00')" : 'NULL';
    $vrRows[] = sprintf(
        "(%d,%d,%d,%s,%s,%s,%s,'%s:00',%s,%s,%s,'%s',%s)",
        $pid, $uid, $propMeta[$pid]['realtor'], q($user[2]), q($user[4]), q($user[3]), $date, $time, $scheduled, q($comment), q($rc), $status, ago($created, 2)
    );
}
$out[] = "INSERT INTO viewing_requests (property_id, user_id, realtor_id, client_name, client_phone, client_email, preferred_date, preferred_time, scheduled_at, comment, realtor_comment, status, created_at) VALUES\n  " . implode(",\n  ", $vrRows) . ";";
$out[] = "";

// ---------------------------------------------------------------- notifications
$out[] = "INSERT INTO notifications (user_id, type, title, body, link, is_read, created_at) VALUES
  (10,'request_status','Просмотр подтверждён','Риелтор подтвердил просмотр объекта «Трёхкомнатная квартира в ЖК «Ала-Тоо Резиденс»».','/account/requests',0," . ago(1) . "),
  (10,'request_status','Просмотр состоялся','Спасибо, что воспользовались EstateHub. Оставьте отзыв о работе риелтора.','/account/requests',1," . ago(6) . "),
  (2,'new_request','Новая заявка на просмотр','Поступила новая заявка от клиента Гульнара Асанова.','/realtor/requests',0," . ago(0, 3) . "),
  (2,'moderation','Объявление отправлено на модерацию','Объявление «Двухкомнатная квартира в клубном доме» ожидает проверки.','/realtor/properties',1," . ago(2) . "),
  (1,'moderation','Новые объявления на модерации','На проверке ожидают объявления риелторов.','/admin/moderation',0," . ago(0, 5) . ");";
$out[] = "";

// ---------------------------------------------------------------- reviews (демонстрационные)
$out[] = "INSERT INTO reviews (user_id, realtor_id, author_name, author_role, rating, text, is_demo, is_published, created_at) VALUES
  (10,2,'Эльмира С.','Купила квартиру в новостройке',5,'Нурлан помог разобраться в документах застройщика и выбрать квартиру с лучшей планировкой. Сделка прошла спокойно и в срок.',1,1," . ago(40) . "),
  (11,4,'Азамат Т.','Снимает квартиру в центре',5,'Нашли квартиру за два дня. Тимур заранее проверил все условия договора, никаких неожиданностей при заселении.',1,1," . ago(31) . "),
  (12,3,'Гульнара А.','Продала дом в Асанбае',4,'Айгерим подготовила дом к показам, сделала хорошие фотографии и нашла покупателя быстрее, чем мы рассчитывали.',1,1," . ago(25) . "),
  (13,6,'Руслан И.','Арендует офис',5,'Данияр подобрал три варианта офисов под наш бюджет и помог договориться о каникулах по аренде на первый месяц.',1,1," . ago(18) . "),
  (14,7,'Камила А.','Купила участок',5,'Алина проверила целевое назначение участка и подключение электричества. Было видно, что она знает рынок.',1,1," . ago(12) . "),
  (15,9,'Эрлан К.','Купил квартиру у Филармонии',4,'Профессиональный подход и честные рекомендации. Отдельное спасибо за помощь с ипотекой.',1,1," . ago(7) . ");";
$out[] = "";

// ---------------------------------------------------------------- contact messages
$out[] = "INSERT INTO contact_messages (name, email, phone, subject, message, status, created_at) VALUES
  ('Максат Шаршеев','maksat@example.test','+996 707 401 239','Оценка квартиры','Хочу продать двухкомнатную квартиру в 12 микрорайоне. Подскажите, как получить оценку?','new'," . ago(1) . "),
  ('Айзада Кадырова','aizada@example.test',NULL,'Сотрудничество','Здравствуйте! Мы застройщик и хотели бы обсудить эксклюзивную продажу квартир в новом комплексе.','processed'," . ago(9) . ");";
$out[] = "";

echo implode("\n", $out), "\n";
