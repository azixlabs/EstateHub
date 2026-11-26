# EstateHub — веб-портал агентства недвижимости

Курсовой проект по теме «Веб-портал агентства недвижимости» (категория IV — коммерческие и маркетинговые проекты).

EstateHub — full-stack платформа агентства недвижимости Бишкека: каталог квартир, домов, офисов и участков с фильтрами и картой, запись на просмотр онлайн, избранное, кабинет риелтора с аналитикой и панель администратора с модерацией. Интерфейс на русском языке, основная валюта — кыргызский сом (KGS), дополнительная — доллар США (USD).

---

## Содержание

1. [Цели и задачи](#цели-и-задачи)
2. [Технологии](#технологии)
3. [Архитектура](#архитектура)
4. [База данных и ER-диаграмма](#база-данных)
5. [Установка и запуск](#установка-и-запуск)
6. [Демонстрационные аккаунты](#демонстрационные-аккаунты)
7. [Роли пользователей](#роли-пользователей)
8. [REST API](#rest-api)
9. [Безопасность](#безопасность)
10. [Пользовательские сценарии](#пользовательские-сценарии)
11. [Тестирование](#тестирование)
12. [Структура проекта](#структура-проекта)

---

## Цели и задачи

**Цель** — автоматизировать поиск недвижимости, публикацию объявлений, взаимодействие клиентов с риелторами и оформление заявок на просмотр.

**Задачи:**

- спроектировать нормализованную базу данных MySQL с внешними ключами и индексами;
- реализовать REST API на PHP с авторизацией, ролями и серверной валидацией;
- создать каталог с серверной фильтрацией, сортировкой, пагинацией и картой;
- реализовать систему заявок на просмотр со статусами и уведомлениями;
- реализовать избранное с синхронизацией между гостевым режимом и аккаунтом;
- создать кабинет риелтора (CRUD объявлений, загрузка фото, заявки, календарь, аналитика);
- создать панель администратора (пользователи, модерация, справочники, статистика);
- обеспечить безопасность (хеширование паролей, CSRF, prepared statements, проверка прав на сервере);
- сделать адаптивный и доступный интерфейс от 320 px до больших экранов.

## Технологии

| Слой | Технологии |
|---|---|
| Frontend | Next.js 15 (App Router), TypeScript, Tailwind CSS 4, компоненты в стиле shadcn/ui на Radix UI, Framer Motion, Lucide React, React Hook Form + Zod, Axios, TanStack Query, Zustand, Embla Carousel, Recharts, Leaflet + OpenStreetMap, Sonner |
| Backend | PHP 8.2+, REST API, PDO, JWT (firebase/php-jwt) в httpOnly-cookie, vlucas/phpdotenv, Composer, MVC-подобная архитектура |
| База данных | MySQL 8 (совместима с MariaDB 10.6+) |
| Шрифты | Manrope и Playfair Display (пакеты @fontsource, работают без интернета) |

Проект не использует платные API и коммерческие сервисы. Карты — OpenStreetMap, фотографии демо-объектов — Unsplash ([лицензия Unsplash](https://unsplash.com/license) разрешает бесплатное использование), загружаемые фото хранятся локально.

## Архитектура

```mermaid
flowchart LR
    B[Браузер] -->|HTML/JS| N[Next.js frontend<br/>localhost:3000]
    B -->|REST JSON + httpOnly cookie<br/>X-CSRF-Token| P[PHP REST API<br/>localhost:8000]
    P --> R[Router + Middleware<br/>CORS · Auth · CSRF · Roles]
    R --> C[Controllers]
    C --> S[Services<br/>бизнес-правила]
    S --> RP[Repositories<br/>PDO prepared statements]
    RP --> DB[(MySQL 8)]
    C --> U[uploads/]
```

**Backend** построен по слоям:

- `public/index.php` — единая точка входа: CORS, заголовки безопасности, аутентификация, CSRF, маршрутизация, обработка ошибок в JSON;
- `routes/api.php` — таблица маршрутов с middleware ролей;
- `controllers/` — разбор запроса и формирование ответа;
- `services/` — бизнес-логика (переходы статусов, модерация, правила заявок, загрузка файлов, токены);
- `repositories/` — SQL-запросы через PDO;
- `models/` — константы предметной области и преобразование строк БД в JSON;
- `middleware/` — `AuthMiddleware`, `CsrfMiddleware`, `CorsMiddleware`;
- `utils/` — `Router`, `Request`, `Response`, `Validator`, `Database`, `Env`, `Paginator`.

**Frontend:**

- `app/(site)` — публичная часть (главная, каталог, объект, риелторы, избранное, вход, личный кабинет);
- `app/realtor` — кабинет риелтора, `app/admin` — панель администратора (свои layout с боковой навигацией);
- `services/` — типизированные обращения к API; `lib/api.ts` — экземпляр Axios с CSRF-заголовком и повтором запроса при устаревшем токене;
- `stores/` — Zustand (сессия, гостевое избранное в localStorage);
- `hooks/` — авторизация, избранное, справочники;
- `components/` — UI-кит, карточки, галерея, карта, формы, таблицы, графики.

Параметры каталога хранятся в URL (`/catalog?deal=sale&district=center&rooms=2,3&sort=price_asc&view=map`), поэтому подборкой можно поделиться ссылкой.

## База данных

Файлы: `database/schema.sql` (структура) и `database/seed.sql` (демо-данные). Seed генерируется детерминированно скриптом `database/tools/generate_seed.php`.

| Таблица | Назначение |
|---|---|
| `roles` | роли: admin, realtor, user |
| `users` | пользователи (email UNIQUE, хеш пароля, статус active/blocked) |
| `realtor_profiles` | анкета риелтора (1:1 с users) |
| `property_types` | категории недвижимости |
| `districts` | районы Бишкека с координатами |
| `amenities` | удобства |
| `properties` | объекты (цена, валюта, площадь, этаж, статус, координаты) |
| `property_images` | фотографии (1:N, обложка, порядок) |
| `property_amenities` | связь объектов и удобств (M:N) |
| `favorites` | избранное (M:N, UNIQUE user+property) |
| `viewing_requests` | заявки на просмотр |
| `property_views` | просмотры объектов (статистика и история пользователя) |
| `notifications` | уведомления |
| `reviews` | отзывы (демо-отзывы помечены `is_demo = 1`) |
| `contact_messages` | сообщения обратной связи |
| `settings` | настройки платформы (курс USD, контакты, премодерация) |
| `login_attempts` | неудачные попытки входа (ограничение перебора) |

Все таблицы имеют первичные ключи, внешние ключи с явными правилами `ON DELETE` (CASCADE для зависимых данных, RESTRICT для справочников, SET NULL для истории), индексы под фильтры каталога, ограничения `UNIQUE` и `CHECK`, поля `created_at`/`updated_at`.

### ER-диаграмма

```mermaid
erDiagram
    roles ||--o{ users : "role_id"
    users ||--o| realtor_profiles : "user_id"
    users ||--o{ properties : "realtor_id"
    property_types ||--o{ properties : "property_type_id"
    districts ||--o{ properties : "district_id"
    properties ||--o{ property_images : "property_id"
    properties ||--o{ property_amenities : "property_id"
    amenities ||--o{ property_amenities : "amenity_id"
    users ||--o{ favorites : "user_id"
    properties ||--o{ favorites : "property_id"
    users ||--o{ viewing_requests : "user_id (клиент)"
    users ||--o{ viewing_requests : "realtor_id"
    properties ||--o{ viewing_requests : "property_id"
    properties ||--o{ property_views : "property_id"
    users ||--o{ property_views : "user_id"
    users ||--o{ notifications : "user_id"
    users ||--o{ reviews : "user_id / realtor_id"

    users {
        int id PK
        tinyint role_id FK
        varchar email UK
        varchar password_hash
        enum status
    }
    properties {
        int id PK
        int realtor_id FK
        smallint property_type_id FK
        smallint district_id FK
        enum deal_type
        decimal price
        enum currency
        decimal area_total
        tinyint rooms
        enum status
        decimal latitude
        decimal longitude
    }
    viewing_requests {
        int id PK
        int property_id FK
        int user_id FK
        int realtor_id FK
        date preferred_date
        time preferred_time
        datetime scheduled_at
        enum status
    }
    favorites {
        int id PK
        int user_id FK
        int property_id FK
    }
```

**Демо-данные:** 37 объектов (продажа и аренда, все статусы), 8 риелторов, 10 посетителей, 1 администратор, 6 категорий, 8 районов, 16 удобств, 150 фотографий, ~900 просмотров за 45 дней, 22 заявки во всех статусах, избранное, уведомления, демонстрационные отзывы. Даты заявок и просмотров вычисляются относительно `NOW()`, поэтому графики и календарь актуальны в день импорта.

## Установка и запуск

### Требования

- PHP 8.2+ с расширениями `pdo_mysql`, `mbstring`, `fileinfo`, `gd` (для проверки изображений используется `getimagesize`);
- Composer 2;
- MySQL 8 (или MariaDB 10.6+);
- Node.js 20+ и npm.

### 1. База данных

**Через консоль:**

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p estatehub < database/seed.sql
```

**Через phpMyAdmin (XAMPP / Open Server):** откройте phpMyAdmin → «Импорт» → выберите `database/schema.sql` (создаст базу `estatehub`), затем выберите базу `estatehub` и импортируйте `database/seed.sql`. Кодировка — `utf8mb4`.

### 2. Backend (PHP)

```bash
cd backend
composer install
cp .env.example .env          # Windows: copy .env.example .env
php -r "echo bin2hex(random_bytes(32));"   # вставьте результат в JWT_SECRET
```

Отредактируйте `backend/.env`:

```dotenv
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=estatehub
DB_USERNAME=root
DB_PASSWORD=
JWT_SECRET=<длинная случайная строка, не короче 32 символов>
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

Запуск встроенным сервером PHP (несколько воркеров ускоряют параллельные запросы):

```bash
PHP_CLI_SERVER_WORKERS=4 php -S localhost:8000 -t public public/index.php
# Windows (PowerShell): $env:PHP_CLI_SERVER_WORKERS=4; php -S localhost:8000 -t public public/index.php
```

Проверка: `http://localhost:8000/api/site` должен вернуть JSON.

**XAMPP / Open Server (Apache).** Скопируйте проект в `htdocs` (или `domains`), включите `mod_rewrite`. API будет доступен по адресу вида `http://localhost/estatehub/backend/public/api` — маршрутизатор сам находит префикс `/api/`. Правила перезаписи уже лежат в `backend/public/.htaccess`. Укажите этот адрес в `APP_URL` и в `NEXT_PUBLIC_API_URL` фронтенда. Удобнее создать виртуальный хост с корнем `backend/public` (например, `estatehub-api.local`).

> Каталог `backend/uploads` должен быть доступен для записи. Файлы отдаются через `GET /uploads/{имя}` после проверки имени и MIME-типа.

### 3. Frontend (Next.js)

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev          # http://localhost:3000
```

`frontend/.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Продакшен-сборка: `npm run build && npm run start`. Проверка типов и линтер: `npm run typecheck`, `npm run lint`.

> Frontend и backend должны открываться с одного хоста (`localhost` и `localhost`, а не `localhost` и `127.0.0.1`), чтобы браузер передавал cookie авторизации (SameSite=Lax).

## Демонстрационные аккаунты

Только для локальной демонстрационной среды. Пароли хранятся в БД в виде bcrypt-хешей.

| Роль | Email | Пароль |
|---|---|---|
| Администратор | `admin@estatehub.test` | `Admin123!` |
| Риелтор | `realtor@estatehub.test` | `Realtor123!` |
| Посетитель | `user@estatehub.test` | `User123!` |

Остальные риелторы (`aigerim@`, `timur@`, `meerim@`, `daniyar@`, `alina@`, `bakyt@`, `zhanna@estatehub.test`) используют пароль `Realtor123!`, посетители (`*@example.test`) — `User123!`. На странице входа есть кнопки быстрого заполнения демо-аккаунтов.

## Роли пользователей

| Возможность | Гость | Посетитель | Риелтор | Администратор |
|---|:-:|:-:|:-:|:-:|
| Каталог, фильтры, карта, карточка объекта, риелторы | ✓ | ✓ | ✓ | ✓ |
| Избранное | localStorage | MySQL + синхронизация | ✓ | ✓ |
| Заявка на просмотр, история и отмена заявок | — | ✓ | ✓ | ✓ |
| Личный кабинет, история просмотров, смена пароля | — | ✓ | ✓ | ✓ |
| Создание, редактирование, удаление своих объявлений, фото | — | — | ✓ | ✓ (любых) |
| Подтверждение, перенос, отклонение заявок | — | — | по своим объектам | все |
| Календарь просмотров, аналитика | — | — | ✓ | — |
| Пользователи, роли, блокировка | — | — | — | ✓ |
| Модерация, категории, районы, настройки, статистика | — | — | — | ✓ |

Регистрация всегда создаёт роль «Посетитель»: поле `role` в запросе игнорируется сервером. Риелтором пользователя назначает администратор.

**Статусы объявления:** черновик → на модерации → опубликован → забронирован / продан / сдан в аренду / архивирован; модератор может отклонить с комментарием. Допустимые переходы проверяются на сервере (`PropertyService::statusColumns`).

**Статусы заявки:** новая → на рассмотрении → подтверждена (с датой и временем) → просмотр состоялся; заявку можно отклонить (риелтор) или отменить (клиент).

## REST API

Базовый адрес: `http://localhost:8000/api`. Все ответы — JSON:

```json
{ "data": { ... }, "meta": { "total": 37, "page": 1, "per_page": 12, "last_page": 4 } }
{ "error": { "status": 422, "message": "Проверьте правильность заполнения полей", "fields": { "email": "Некорректный email" } } }
```

Коды: `200`, `201`, `400`, `401` (нет авторизации), `403` (нет прав), `404`, `405`, `409` (конфликт состояния), `419` (неверный CSRF-токен), `422` (ошибки валидации), `429` (слишком много попыток), `500`.

### Авторизация

| Метод | Маршрут | Доступ | Описание |
|---|---|---|---|
| POST | `/auth/register` | все | регистрация посетителя, устанавливает cookie |
| POST | `/auth/login` | все | вход; 5 неудачных попыток → 429 на 15 минут |
| POST | `/auth/logout` | все | выход |
| GET | `/auth/me` | все | текущий пользователь и CSRF-токен |

### Профиль

| Метод | Маршрут | Описание |
|---|---|---|
| GET / PUT | `/profile` | данные профиля (для риелтора — с публичной анкетой) |
| PUT | `/profile/password` | смена пароля |
| GET / DELETE | `/profile/history` | история просмотров объектов |

### Недвижимость

| Метод | Маршрут | Доступ | Описание |
|---|---|---|---|
| GET | `/properties` | все | каталог с фильтрами и пагинацией |
| GET | `/properties/map` | все | точки для карты с теми же фильтрами |
| GET | `/properties/by-ids?ids=1,2` | все | объекты по списку (гостевое избранное) |
| GET | `/properties/{id}` | все* | карточка объекта, учитывает просмотр |
| GET | `/properties/{id}/similar` | все | похожие объекты |
| POST | `/properties` | риелтор, админ | создание |
| PUT | `/properties/{id}` | владелец, админ | редактирование (поля, фото, удобства) |
| PATCH | `/properties/{id}/status` | владелец, админ | смена статуса |
| DELETE | `/properties/{id}` | владелец, админ | удаление |

\* черновики и объявления на модерации видят только владелец и администратор.

Параметры каталога: `q`, `deal` (sale/rent), `type` (slug через запятую), `district`, `price_min`, `price_max` (в сомах, USD пересчитывается по курсу), `rooms` (`0,1,2,4+`), `area_min/max`, `floor_min/max`, `renovation`, `furnished` (1/0), `year_min/max`, `available=1`, `featured=1`, `realtor_id`, `sort` (`newest`, `price_asc`, `price_desc`, `popular`, `area_desc`), `page`, `per_page`.

### Избранное

| Метод | Маршрут | Описание |
|---|---|---|
| GET | `/favorites` | избранные объекты |
| GET | `/favorites/ids` | только идентификаторы |
| POST | `/favorites/{propertyId}` | добавить |
| DELETE | `/favorites/{propertyId}` | удалить |
| POST | `/favorites/sync` | перенос гостевого избранного `{ "ids": [1,2] }` |

### Заявки на просмотр

| Метод | Маршрут | Доступ | Описание |
|---|---|---|---|
| GET | `/viewing-requests` | авторизованные | посетитель — свои, риелтор — по своим объектам, админ — все; `status`, `q`, `from`, `to`, `scope=mine` |
| POST | `/viewing-requests` | авторизованные | создание; запрещено для забронированных/проданных/сданных объектов, прошедших дат и времени вне 08:00–21:00 |
| GET | `/viewing-requests/{id}` | участники заявки, админ | детали |
| PATCH | `/viewing-requests/{id}/status` | ответственный риелтор, админ | `in_review`, `confirmed` (+ `scheduled_date`, `scheduled_time`), `rejected`, `completed` |
| PATCH | `/viewing-requests/{id}/cancel` | автор заявки | отмена |

### Риелторы

| Метод | Маршрут | Доступ | Описание |
|---|---|---|---|
| GET | `/realtors` | все | список риелторов |
| GET | `/realtors/{id}` | все | профиль, объекты, отзывы |
| GET | `/realtor/properties` | риелтор | свои объявления с фильтрами |
| GET | `/realtor/statistics` | риелтор | показатели, активность за 30 дней, ближайшие встречи |

### Администрирование (роль admin)

| Метод | Маршрут | Описание |
|---|---|---|
| GET | `/admin/statistics` | сводка, регистрации по месяцам, популярные категории и районы |
| GET | `/admin/users` | пользователи (`q`, `role`, `status`) |
| PATCH | `/admin/users/{id}/status` | блокировка / разблокировка |
| PATCH | `/admin/users/{id}/role` | смена роли |
| GET / PATCH | `/admin/realtors`, `/admin/realtors/{id}` | профили риелторов |
| GET | `/admin/properties` | все объекты |
| PATCH | `/admin/properties/{id}/moderation` | `approve` или `reject` с комментарием |
| PATCH | `/admin/properties/{id}/feature` | рекомендуемый объект |
| GET / POST / PUT / DELETE | `/admin/property-types[/{id}]` | категории |
| GET / POST / PUT / DELETE | `/admin/districts[/{id}]` | районы |
| GET / PUT | `/admin/settings` | настройки платформы |
| GET / PATCH | `/admin/messages[/{id}]` | обратная связь |
| GET / PATCH / DELETE | `/admin/reviews[/{id}]` | модерация отзывов |

### Справочники и прочее

| Метод | Маршрут | Описание |
|---|---|---|
| GET | `/districts`, `/property-types`, `/amenities` | справочники |
| GET | `/site` | курс USD, контакты, сводка для главной |
| GET / POST | `/reviews` | опубликованные отзывы / новый отзыв после состоявшегося просмотра |
| POST | `/uploads` | загрузка фото объекта (`files[]`, риелтор/админ) |
| POST | `/uploads/avatar` | загрузка аватара |
| GET | `/notifications` | уведомления и число непрочитанных |
| PATCH | `/notifications/{id}/read`, `/notifications/read-all` | отметить прочитанными |
| POST | `/contact` | сообщение обратной связи |

## Безопасность

- пароли — `password_hash()` / `password_verify()` (bcrypt), автоматический rehash;
- все SQL-запросы — PDO prepared statements с `ATTR_EMULATE_PREPARES = false`; спецсимволы `LIKE` экранируются;
- JWT (HS256) хранится в **httpOnly**-cookie `SameSite=Lax`; секрет и параметры — в `.env`;
- CSRF: токен подписан внутри JWT и передаётся клиентом в заголовке `X-CSRF-Token` для всех изменяющих запросов (`CsrfMiddleware`, `hash_equals`);
- CORS — только источники из `CORS_ALLOWED_ORIGINS`;
- роли и принадлежность объектов проверяются на сервере (`AuthMiddleware::roles`, `PropertyService::findManageable`, проверки в `ViewingRequestService`); статус пользователя проверяется при каждом запросе — блокировка действует мгновенно;
- ограничение перебора паролей: 5 неудачных попыток для пары IP + email за 15 минут, 30 — для IP;
- серверная валидация всех входных данных (`Validator`), удаление HTML-тегов из текстовых полей (защита от XSS; React дополнительно экранирует вывод);
- загрузка файлов: проверка MIME по содержимому (`finfo`), размера, разрешения изображения, случайные имена, запрет выполнения скриптов в `uploads/`;
- заголовки `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`; ошибки БД не раскрываются при `APP_DEBUG=false`;
- frontend принимает в `?next=` только внутренние пути (защита от open redirect).

## Пользовательские сценарии

1. **Поиск жилья.** Гость открывает главную, в форме быстрого поиска выбирает «Арендовать», район и бюджет → каталог с применёнными фильтрами. Переключает вид на «Карта», уточняет фильтр по комнатам, сортирует по цене.
2. **Избранное.** Гость добавляет объекты в избранное (localStorage), затем входит — избранное переносится в аккаунт и хранится в MySQL.
3. **Запись на просмотр.** Посетитель на странице объекта нажимает «Записаться на просмотр», выбирает дату и время. Риелтор получает уведомление, в кабинете подтверждает заявку или переносит время; посетитель видит статус в разделе «Мои заявки» и может отменить заявку. После состоявшегося просмотра клиент может оставить отзыв о риелторе.
4. **Публикация объявления.** Риелтор создаёт объявление, загружает фото, выбирает обложку, указывает точку на карте и отправляет на модерацию. Администратор в разделе «Модерация» открывает предпросмотр и одобряет или отклоняет с комментарием. После продажи риелтор меняет статус на «Продан».
5. **Администрирование.** Администратор блокирует пользователя, назначает роль риелтора, добавляет район, меняет курс доллара (цены в каталоге пересчитываются), смотрит статистику регистраций и популярных районов.

## Тестирование

Интеграционные тесты API (77 проверок: каталог, SQL-инъекция, роли, CSRF, избранное, заявки, модерация, блокировка, ограничение попыток входа). Тесты создают и удаляют собственные данные:

```bash
cd backend
php -S localhost:8000 -t public public/index.php &
php tests/run.php http://localhost:8000/api
```

> Тест ограничения попыток входа намеренно делает неудачные попытки для случайного email — демонстрационные аккаунты не блокируются.

Frontend: `npm run typecheck`, `npm run lint`, `npm run build`.

## Структура проекта

```
estatehub/
├── backend/
│   ├── public/          index.php, .htaccess — точка входа
│   ├── config/          app.php, database.php, bootstrap.php
│   ├── controllers/     Auth, Property, Favorite, ViewingRequest, Realtor, Admin, …
│   ├── models/          Property, ViewingRequest, User
│   ├── repositories/    SQL-доступ к данным
│   ├── services/        бизнес-логика, JWT, загрузка файлов
│   ├── middleware/      Auth, CSRF, CORS
│   ├── routes/          api.php
│   ├── utils/           Router, Request, Response, Validator, Database, Env
│   ├── uploads/         загруженные изображения
│   ├── tests/           run.php — интеграционные тесты
│   ├── composer.json
│   └── .env.example
├── frontend/
│   ├── app/             (site), realtor, admin, not-found, error
│   ├── components/      ui, layout, home, catalog, property, dashboard, forms, shared
│   ├── hooks/  lib/  services/  stores/  types/  public/
│   └── .env.example
├── database/
│   ├── schema.sql
│   ├── seed.sql
│   └── tools/generate_seed.php
├── docs/
│   └── architecture.md
├── README.md
└── .gitignore
```

## Лицензии изображений

Фотографии демонстрационных объектов, районов и риелторов подключаются по ссылкам с Unsplash и распространяются по [лицензии Unsplash](https://unsplash.com/license). Если фото недоступно (нет интернета), интерфейс показывает аккуратную заглушку. Карты — © участники OpenStreetMap.
