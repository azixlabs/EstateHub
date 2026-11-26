# Архитектура EstateHub — ключевые потоки

## Авторизация и CSRF

```mermaid
sequenceDiagram
    participant B as Браузер (Next.js)
    participant A as PHP API
    participant D as MySQL
    B->>A: POST /api/auth/login {email, password}
    A->>D: SELECT users (prepared statement)
    A->>A: password_verify, проверка login_attempts
    A-->>B: Set-Cookie: eh_token (httpOnly, SameSite=Lax) + {user, csrf_token}
    Note over B: csrf_token хранится в памяти (Zustand)
    B->>A: POST /api/favorites/5  + Cookie + X-CSRF-Token
    A->>A: AuthMiddleware: JWT → пользователь, проверка status = active
    A->>A: CsrfMiddleware: hash_equals(jwt.csrf, X-CSRF-Token)
    A->>D: INSERT IGNORE INTO favorites
    A-->>B: 201 {ids}
```

При перезагрузке страницы клиент вызывает `GET /api/auth/me`, который возвращает пользователя и CSRF-токен из подписанного JWT. Если токен устарел (ответ 419), Axios-перехватчик обновляет сессию и повторяет запрос.

## Заявка на просмотр

```mermaid
stateDiagram-v2
    [*] --> new: клиент создаёт заявку
    new --> in_review: риелтор берёт в работу
    new --> confirmed: риелтор назначает дату и время
    in_review --> confirmed
    confirmed --> confirmed: перенос времени
    confirmed --> completed: просмотр состоялся
    new --> rejected
    in_review --> rejected
    confirmed --> rejected
    new --> cancelled: клиент отменяет
    in_review --> cancelled
    confirmed --> cancelled
```

Серверные правила (`ViewingRequestService`): объект должен иметь статус «Опубликован»; дата и время — в будущем, не дальше 90 дней, с 08:00 до 21:00; одна активная заявка на объект от одного клиента; нельзя записаться на собственный объект. Каждое изменение статуса создаёт уведомление второй стороне.

## Жизненный цикл объявления

```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> moderation: отправить на проверку
    moderation --> published: модератор одобрил
    moderation --> rejected: модератор отклонил (с комментарием)
    rejected --> moderation: исправлено и отправлено повторно
    published --> reserved
    reserved --> published
    published --> sold: только продажа
    published --> rented: только аренда
    reserved --> sold
    reserved --> rented
    sold --> published
    rented --> published
    published --> archived
    archived --> draft
```

Если администратор выключил премодерацию в настройках, отправка на проверку сразу публикует объявление. Администратор может выставить любой статус.

## Цены и валюта

Цена хранится в валюте объявления (`KGS` или `USD`). Фильтрация и сортировка по цене выполняются в сомах: выражение `CASE WHEN currency = 'USD' THEN price * курс ELSE price END`, где курс берётся из таблицы `settings` и редактируется администратором. API возвращает `price_kgs` и `price_usd`, интерфейс показывает основную цену и приведённую во вторую валюту.

## Просмотры и история

`GET /api/properties/{id}` записывает строку в `property_views` (не чаще раза в 30 минут для одного посетителя, хеш IP + User-Agent + секрет), увеличивает счётчик `views_count`. Для авторизованных пользователей эти записи формируют «Историю просмотров», а агрегаты по дням — графики в кабинете риелтора и панели администратора.
