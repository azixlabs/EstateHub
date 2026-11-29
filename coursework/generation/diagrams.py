"""
Схемы для отчёта и презентации EstateHub (Graphviz → PNG).
Запуск: python3 coursework/generation/diagrams.py
Все схемы построены по фактическому коду: database/schema.sql, backend/routes/api.php,
frontend/app/*, services/*.
"""
import os
import subprocess

OUT = os.path.join(os.path.dirname(__file__), "..", "diagrams")
os.makedirs(OUT, exist_ok=True)

INK = "#172D26"
FOREST = "#285B48"
GOLD = "#B89B72"
SAND = "#EFECE6"
MILK = "#F8F7F4"
FONT = "Times New Roman"

COMMON = f'''
  graph [fontname="{FONT}", bgcolor="white", pad="0.3", dpi=220];
  node  [fontname="{FONT}", fontsize=13, color="{INK}", fontcolor="{INK}", penwidth=1.3];
  edge  [fontname="{FONT}", fontsize=11, color="{INK}", fontcolor="{INK}", penwidth=1.1, arrowsize=0.7];
'''


def render(name, body, engine="dot"):
    path = os.path.join(OUT, name + ".dot")
    with open(path, "w", encoding="utf-8") as f:
        f.write(body)
    subprocess.run([engine, "-Tpng", path, "-o", os.path.join(OUT, name + ".png")], check=True)
    os.remove(path)
    print("ok", name)


# ---------------------------------------------------------------- 1. Архитектура
render("01_architecture", f'''digraph G {{ {COMMON}
  rankdir=TB; nodesep=0.5; ranksep=0.35; newrank=true;
  node [shape=box, style="rounded,filled", fillcolor="{MILK}", margin="0.14,0.07", fontsize=15, width=2.9];
  edge [fontsize=13];
  user [label="Пользователь\nбраузер: ПК, планшет, смартфон", fillcolor="{SAND}", width=4.2];
  subgraph cluster_fe {{ label="Клиент — Next.js (порт 3000)"; style="rounded,dashed"; color="{GOLD}"; fontsize=15;
    pages [label="Страницы App Router\n(site) · realtor · admin"];
    state [label="TanStack Query · Zustand\nReact Hook Form + Zod"];
    axios [label="Axios (lib/api.ts)\ncookie + X-CSRF-Token"];
    pages -> state -> axios;
  }}
  subgraph cluster_be {{ label="Сервер — PHP 8 REST API (порт 8000)"; style="rounded,dashed"; color="{GOLD}"; fontsize=15;
    front [label="public/index.php\nфронт-контроллер"];
    mw [label="Middleware\nCORS · JWT · CSRF · роли"];
    ctrl [label="Controllers → Services"];
    repo [label="Repositories\nPDO prepared statements"];
    front -> mw -> ctrl -> repo;
  }}
  db [label="MySQL 8\nбаза estatehub (17 таблиц)", shape=cylinder, fillcolor="{FOREST}", fontcolor="white", color="{FOREST}"];
  files [label="backend/uploads\nзагруженные фото", shape=folder, fillcolor="{SAND}"];
  ext [label="Unsplash (фото демо-объектов)\nOpenStreetMap (тайлы карты)", fillcolor="white", style="rounded,dashed"];
  user -> pages [label=" HTTP"];
  axios -> front [label=" REST / JSON", color="{FOREST}", fontcolor="{FOREST}", penwidth=1.8, constraint=false];
  {{rank=same; pages; front}}
  repo -> db [label=" SQL"];
  ctrl -> files [style=dashed, constraint=false];
  {{rank=same; repo; files}}
  axios -> ext [style=dashed, arrowhead=vee, label=" изображения, карта"];
}}''')

# ---------------------------------------------------------------- 2. Карта сайта
def block(name, title, rows, head=INK):
    cells = "".join(f'<TR><TD ALIGN="LEFT"><FONT POINT-SIZE="15">{r}</FONT></TD></TR>' for r in rows)
    return f'''{name} [shape=plain, label=<<TABLE BORDER="1" CELLBORDER="0" CELLSPACING="0" CELLPADDING="5" COLOR="{INK}" BGCOLOR="{MILK}">
<TR><TD BGCOLOR="{head}"><FONT COLOR="white" POINT-SIZE="16"><B>{title}</B></FONT></TD></TR>{cells}</TABLE>>];'''


render("02_sitemap", f'''digraph G {{ {COMMON}
  rankdir=TB; nodesep=0.25; ranksep=0.45;
  home [label="Главная страница /", shape=box, style="rounded,filled", fillcolor="{INK}", fontcolor="white", fontsize=17, margin="0.25,0.1"];
  {block("pub", "Публичная часть", ["Каталог /catalog", "   (сетка · список · карта;", "   «Купить», «Арендовать»)", "   → Объект /properties/[id]", "      → фотогалерея", "      → заявка на просмотр", "Риелторы /realtors", "   → профиль /realtors/[id]", "О компании /about", "Избранное /favorites"], GOLD)}
  {block("auth", "Авторизация", ["Вход /login", "Регистрация /register", "Служебные: 404, /403"], GOLD)}
  {block("acc", "Личный кабинет /account", ["Профиль", "Избранное", "Мои заявки", "История просмотров", "Настройки"], FOREST)}
  {block("rlt", "Кабинет риелтора /realtor", ["Обзор", "Мои объявления", "Новое / редактирование", "Заявки клиентов", "Календарь · Аналитика", "Профиль"], FOREST)}
  {block("adm", "Администратор /admin", ["Обзор · Статистика", "Пользователи · Риелторы", "Объекты · Модерация", "Заявки", "Категории · Районы", "Обратная связь · Отзывы", "Настройки"], FOREST)}
  home -> {{pub auth acc}};
  home -> {{rlt adm}} [minlen=2];
}}''')

# ---------------------------------------------------------------- 3. Use case
render("03_usecase", f'''digraph G {{ {COMMON}
  rankdir=LR; nodesep=0.08; ranksep=0.9; splines=true;
  node [shape=box, style="rounded,filled", fillcolor="{SAND}", fontsize=16, width=1.8, height=0.6];
  guest [label="Гость"]; user [label="Посетитель"]; realtor [label="Риелтор"]; admin [label="Администратор"];
  {{rank=same; guest; user; realtor; admin}}
  node [shape=ellipse, fillcolor="{MILK}", fontsize=15, width=0, height=0.5, margin="0.08,0.03"];
  subgraph cluster_sys {{ label="Система EstateHub"; style="rounded"; color="{GOLD}"; fontsize=14;
    u1 [label="Просматривать каталог,\\nискать, фильтровать"];
    u2 [label="Просматривать объект,\\nфотогалерею, карту"];
    u3 [label="Регистрироваться и входить"];
    u4 [label="Вести избранное"];
    u5 [label="Отправлять и отменять\\nзаявки на просмотр"];
    u6 [label="Управлять профилем\\nи историей просмотров"];
    u7 [label="Создавать, редактировать,\\nудалять объявления"];
    u8 [label="Подтверждать, переносить,\\nотклонять заявки"];
    u9 [label="Просматривать календарь\\nи аналитику"];
    u10 [label="Модерировать объявления"];
    u11 [label="Управлять пользователями\\nи ролями"];
    u12 [label="Вести справочники,\\nнастройки, отзывы"];
    u13 [label="Просматривать статистику\\nплатформы"];
    {{rank=same; u1; u2; u3; u4; u5; u6; u7; u8; u9; u10; u11; u12; u13}}
  }}
  edge [arrowhead=none, color="#3B4A44"];
  guest -> {{u1 u2 u3 u4}};
  user -> {{u4 u5 u6}};
  realtor -> {{u7 u8 u9}};
  admin -> {{u8 u10 u11 u12 u13}};
  edge [arrowhead=empty, color="{GOLD}", constraint=false, style=dashed];
  user -> guest; realtor -> user; admin -> user;
}}''')

# ---------------------------------------------------------------- 4. ER-диаграмма
def table(name, title, rows, color=MILK, k=14, t=13, h=15):
    cells = "".join(
        f'<TR><TD ALIGN="LEFT" BALIGN="LEFT"><FONT POINT-SIZE="{k}">{key}</FONT></TD><TD ALIGN="LEFT"><FONT POINT-SIZE="{t}" COLOR="#4A4F4C">{typ}</FONT></TD></TR>'
        for key, typ in rows
    )
    return f'''{name} [shape=plain, label=<<TABLE BORDER="1" CELLBORDER="0" CELLSPACING="0" CELLPADDING="3" COLOR="{INK}" BGCOLOR="white">
<TR><TD COLSPAN="2" BGCOLOR="{INK}"><FONT COLOR="white" POINT-SIZE="{h}"><B>{title}</B></FONT></TD></TR>{cells}</TABLE>>];'''

ER_TABLES = [
    ("roles", "roles", [("PK id", "TINYINT"), ("UK slug", "VARCHAR(32)"), ("name", "VARCHAR(64)")]),
    ("users", "users", [("PK id", "INT"), ("FK role_id", "TINYINT"), ("name", "VARCHAR(120)"), ("UK email", "VARCHAR(190)"), ("phone", "VARCHAR(32)"), ("password_hash", "VARCHAR(255)"), ("status", "ENUM"), ("created_at", "TIMESTAMP")]),
    ("realtor_profiles", "realtor_profiles", [("PK id", "INT"), ("FK UK user_id", "INT"), ("position", "VARCHAR(120)"), ("experience_years", "TINYINT"), ("deals_count", "INT")]),
    ("property_types", "property_types", [("PK id", "SMALLINT"), ("UK slug", "VARCHAR(64)"), ("UK name", "VARCHAR(120)")]),
    ("districts", "districts", [("PK id", "SMALLINT"), ("UK slug", "VARCHAR(64)"), ("UK name", "VARCHAR(120)"), ("latitude, longitude", "DECIMAL")]),
    ("properties", "properties", [("PK id", "INT"), ("FK realtor_id", "INT"), ("FK property_type_id", "SMALLINT"), ("FK district_id", "SMALLINT"), ("title", "VARCHAR(190)"), ("deal_type", "ENUM(sale,rent)"), ("price", "DECIMAL(14,2)"), ("currency", "ENUM(KGS,USD)"), ("area_total", "DECIMAL(8,2)"), ("rooms, floor", "TINYINT, SMALLINT"), ("status", "ENUM(8)"), ("views_count", "INT")]),
    ("property_images", "property_images", [("PK id", "INT"), ("FK property_id", "INT"), ("url", "VARCHAR(500)"), ("is_cover", "TINYINT(1)"), ("sort_order", "SMALLINT")]),
    ("amenities", "amenities", [("PK id", "SMALLINT"), ("UK slug", "VARCHAR(64)"), ("name", "VARCHAR(120)")]),
    ("property_amenities", "property_amenities", [("PK,FK property_id", "INT"), ("PK,FK amenity_id", "SMALLINT")]),
    ("favorites", "favorites", [("PK id", "INT"), ("FK user_id", "INT"), ("FK property_id", "INT"), ("UK (user_id, property_id)", "UNIQUE")]),
    ("viewing_requests", "viewing_requests", [("PK id", "INT"), ("FK property_id", "INT"), ("FK user_id", "INT"), ("FK realtor_id", "INT"), ("preferred_date", "DATE"), ("preferred_time", "TIME"), ("scheduled_at", "DATETIME"), ("status", "ENUM(6)")]),
    ("property_views", "property_views", [("PK id", "BIGINT"), ("FK property_id", "INT"), ("FK user_id (NULL)", "INT"), ("visitor_hash", "CHAR(64)"), ("viewed_at", "TIMESTAMP")]),
    ("notifications", "notifications", [("PK id", "INT"), ("FK user_id", "INT"), ("title", "VARCHAR(190)"), ("is_read", "TINYINT(1)")]),
    ("reviews", "reviews", [("PK id", "INT"), ("FK user_id (NULL)", "INT"), ("FK realtor_id (NULL)", "INT"), ("rating", "TINYINT 1..5"), ("is_published", "TINYINT(1)")]),
]
ER_STANDALONE = [
    ("contact_messages", "contact_messages", [("PK id", "INT"), ("name, email", "VARCHAR"), ("message", "VARCHAR(3000)"), ("status", "ENUM")]),
    ("settings", "settings", [("PK setting_key", "VARCHAR(64)"), ("setting_value", "VARCHAR(1000)")]),
    ("login_attempts", "login_attempts", [("PK id", "BIGINT"), ("ip_address", "VARCHAR(45)"), ("email", "VARCHAR(190)")]),
]
ER_EDGES = [
    ("roles", "users", "1 : N"),
    ("users", "realtor_profiles", "1 : 1"),
    ("users", "properties", "1 : N\\n(риелтор)"),
    ("property_types", "properties", "1 : N"),
    ("districts", "properties", "1 : N"),
    ("properties", "property_images", "1 : N"),
    ("properties", "property_amenities", "1 : N"),
    ("amenities", "property_amenities", "1 : N"),
    ("users", "favorites", "1 : N"),
    ("properties", "favorites", "1 : N"),
    ("users", "viewing_requests", "1 : N\\n(клиент, риелтор)"),
    ("properties", "viewing_requests", "1 : N"),
    ("properties", "property_views", "1 : N"),
    ("users", "property_views", "1 : N"),
    ("users", "notifications", "1 : N"),
    ("users", "reviews", "1 : N"),
]
er_nodes = "\n".join(table(*t) for t in ER_TABLES)
er_edges = "\n".join(f'{a} -> {b} [label="{l}", arrowhead=crow, arrowtail=tee, dir=both, fontsize=14];' for a, b, l in ER_EDGES)
render("04_er", f'''digraph G {{ {COMMON}
  rankdir=LR; nodesep=0.25; ranksep=0.9; splines=true;
  {er_nodes}
  {er_edges}
  subgraph cluster_aux {{ label="Служебные таблицы (без внешних ключей)"; style="rounded,dashed"; color="{GOLD}"; fontsize=12;
    {"".join(table(*t) for t in ER_STANDALONE)}
  }}
}}''')

# Упрощённая ER для презентации (основные таблицы)
CORE = ["users", "properties", "property_images", "favorites", "viewing_requests", "property_types", "districts", "realtor_profiles"]
core_nodes = "\n".join(table(*t, k=18, t=17, h=19) for t in ER_TABLES if t[0] in CORE)
core_edges = "\n".join(
    f'{a} -> {b} [label=" {l.split(chr(92))[0]}", arrowhead=crow, arrowtail=tee, dir=both, fontsize=18];' for a, b, l in ER_EDGES if a in CORE and b in CORE
)
render("04b_er_core", f'''digraph G {{ {COMMON}
  rankdir=TB; nodesep=0.15; ranksep=0.55; pad="0.1";
  {{rank=same; property_types; districts; realtor_profiles}}
  {core_nodes}
  {core_edges}
}}''')

# ---------------------------------------------------------------- 5. Блок-схемы алгоритмов
FLOW = f'''
  rankdir=TB; nodesep=0.25; ranksep=0.28;
  node [shape=box, style="rounded,filled", fillcolor="{MILK}", fontsize=15, margin="0.12,0.06", width=0];
  edge [fontsize=14];
  start [label="Начало", shape=ellipse, fillcolor="{INK}", fontcolor="white"];
  end [label="Конец", shape=ellipse, fillcolor="{INK}", fontcolor="white"];
'''


def flow(name, body):
    render(name, f"digraph G {{ {COMMON} {FLOW} {body} }}")


D = 'shape=diamond, fillcolor="white", width=0, height=0, margin="0.02,0.02", fontsize=14'
IO = f'shape=parallelogram, fillcolor="{SAND}"'

flow("05_flow_auth", f'''
  in [label="Ввод email и пароля", {IO}];
  v [label="Zod-валидация\\nна клиенте", {D}];
  post [label="POST /api/auth/login"];
  lim [label="Неудачных попыток\\n≥ 5 за 15 мин?", {D}];
  e429 [label="Ответ 429:\\nвход временно заблокирован", fillcolor="#F7E8E6"];
  chk [label="password_verify()\\nи status = active?", {D}];
  e401 [label="Запись в login_attempts,\\nответ 401 / 403", fillcolor="#F7E8E6"];
  tok [label="Выпуск JWT (HS256)\\nс CSRF-токеном внутри"];
  ck [label="Set-Cookie eh_token\\n(httpOnly, SameSite=Lax)"];
  redir [label="Переход в кабинет\\nпо роли пользователя", {IO}];
  start -> in -> v;
  v -> in [label="ошибка"];
  v -> post [label="ок"];
  post -> lim; lim -> e429 [label="да"]; lim -> chk [label="нет"];
  chk -> e401 [label="нет"]; chk -> tok [label="да"]; tok -> ck -> redir -> end;
  e401 -> in [style=dashed]; e429 -> end;
''')

flow("06_flow_filter", f'''
  in [label="Выбор фильтров:\\nсделка, тип, район, цена,\\nкомнаты, площадь, сортировка", {IO}];
  url [label="Запись параметров в URL\\n(useCatalogParams, задержка 500 мс)"];
  q [label="GET /api/properties?…"];
  w [label="Формирование WHERE\\nс плейсхолдерами PDO\\n(buildFilters)"];
  cur [label="Цена в долларах?", {D}];
  conv [label="Пересчёт в сомы:\\nprice × usd_rate"];
  sql [label="COUNT(*) для пагинации +\\nSELECT … ORDER BY … LIMIT"];
  emp [label="Найдены объекты?", {D}];
  none [label="Пустое состояние\\nи кнопка сброса фильтров", fillcolor="white"];
  show [label="Вывод карточек, числа\\nнайденных объектов и страниц", {IO}];
  start -> in -> url -> q -> w -> cur;
  cur -> conv [label="учёт в условии"]; cur -> sql [label="KGS"]; conv -> sql;
  sql -> emp; emp -> show [label="да"]; emp -> none [label="нет"];
  show -> end; none -> end;
''')

flow("07_flow_favorite", f'''
  click [label="Нажатие на кнопку\\n«сердце» на карточке", {IO}];
  auth [label="Пользователь\\nавторизован?", {D}];
  ls [label="Сохранение id\\nв localStorage (Zustand persist)"];
  opt [label="Оптимистичное обновление\\nсчётчика в шапке"];
  api [label="POST или DELETE\\n/api/favorites/{{id}}"];
  ok [label="Ответ сервера\\nуспешный?", {D}];
  db [label="INSERT IGNORE / DELETE\\nв таблице favorites"];
  rb [label="Откат состояния,\\nсообщение об ошибке", fillcolor="#F7E8E6"];
  sync [label="После входа:\\nPOST /api/favorites/sync", fillcolor="white", style="rounded,dashed"];
  start -> click -> auth;
  auth -> ls [label="нет"]; ls -> sync [style=dashed]; sync -> end [style=dashed];
  auth -> opt [label="да"]; opt -> api -> ok;
  ok -> db [label="да"]; ok -> rb [label="нет"];
  db -> end; rb -> end;
''')

flow("08_flow_request", f'''
  btn [label="«Записаться на просмотр»", {IO}];
  au [label="Пользователь\\nавторизован?", {D}];
  lg [label="Предложение войти\\nили зарегистрироваться", fillcolor="white"];
  form [label="Заполнение формы:\\nимя, телефон, email,\\nдата, время, комментарий", {IO}];
  zv [label="Проверка Zod:\\nдата не в прошлом", {D}];
  post [label="POST /api/viewing-requests"];
  st [label="Объект в статусе\\n«Опубликован»?", {D}];
  slot [label="Время в будущем,\\n08:00–21:00, ≤ 90 дней?", {D}];
  dup [label="Есть активная заявка\\nна этот объект?", {D}];
  err [label="Ответ 409 / 422\\nс сообщением", fillcolor="#F7E8E6"];
  save [label="INSERT в viewing_requests\\n(status = new)"];
  ntf [label="Уведомление риелтору\\n(notifications)"];
  okk [label="Экран «Заявка отправлена»", {IO}];
  start -> btn -> au; au -> lg [label="нет"]; lg -> end;
  au -> form [label="да"]; form -> zv; zv -> form [label="ошибка"]; zv -> post [label="ок"];
  post -> st; st -> err [label="нет"]; st -> slot [label="да"];
  slot -> err [label="нет"]; slot -> dup [label="да"];
  dup -> err [label="да"]; dup -> save [label="нет"];
  save -> ntf -> okk -> end; err -> end;
''')

flow("09_flow_request_processing", f'''
  list [label="Риелтор открывает\\n«Заявки клиентов»", {IO}];
  own [label="Заявка относится\\nк его объекту?", {D}];
  e403 [label="Ответ 403", fillcolor="#F7E8E6"];
  act [label="Выбор действия", {D}];
  rev [label="in_review —\\nвзять в работу"];
  conf [label="confirmed — указать\\nдату и время просмотра"];
  rej [label="rejected — отклонить\\nс комментарием"];
  done [label="completed — просмотр\\nсостоялся"];
  tr [label="Переход допустим\\nиз текущего статуса?", {D}];
  e409 [label="Ответ 409", fillcolor="#F7E8E6"];
  upd [label="UPDATE viewing_requests\\n(status, scheduled_at, комментарий)"];
  ntf [label="Уведомление клиенту;\\nстатус виден в «Мои заявки»"];
  start -> list -> own; own -> e403 [label="нет"]; own -> act [label="да"];
  act -> {{rev conf rej done}};
  {{rev conf rej done}} -> tr;
  tr -> e409 [label="нет"]; tr -> upd [label="да"]; upd -> ntf -> end; e403 -> end; e409 -> end;
''')

flow("10_flow_listing", f'''
  form [label="Заполнение формы объявления\\n(PropertyForm)", {IO}];
  up [label="Загрузка фото:\\nPOST /api/uploads"];
  mime [label="MIME по содержимому,\\nразмер ≤ 5 МБ,\\nразрешение?", {D}];
  e422 [label="Ответ 422 с причиной", fillcolor="#F7E8E6"];
  cov [label="Выбор обложки\\nи порядка фото"];
  post [label="POST /api/properties"];
  val [label="Серверная валидация\\n(этаж ≤ этажности и др.)", {D}];
  tx [label="Транзакция: INSERT properties,\\nproperty_images, property_amenities"];
  pm [label="Премодерация\\nвключена?", {D}];
  mod [label="status = moderation,\\nуведомление администратору"];
  pub [label="status = published"];
  adm [label="Администратор:\\nодобрить или отклонить?", {D}];
  rej [label="status = rejected\\n+ комментарий риелтору", fillcolor="white"];
  start -> form -> up -> mime; mime -> e422 [label="нет"]; e422 -> up [style=dashed];
  mime -> cov [label="да"]; cov -> post -> val; val -> form [label="ошибки"]; val -> tx [label="ок"];
  tx -> pm; pm -> mod [label="да"]; pm -> pub [label="нет"];
  mod -> adm; adm -> pub [label="одобрить"]; adm -> rej [label="отклонить"];
  pub -> end; rej -> end;
''')

# ---------------------------------------------------------------- 6. Диаграммы состояний
STATE = f'''rankdir=LR; nodesep=0.35; ranksep=0.6;
  node [shape=box, style="rounded,filled", fillcolor="{MILK}", fontsize=16];
  edge [fontsize=14];
  s0 [shape=point, width=0.18, color="{INK}"];'''
render("11_states_request", f'''digraph G {{ {COMMON} {STATE}
  new [label="new\\nНовая"]; in_review [label="in_review\\nНа рассмотрении"]; confirmed [label="confirmed\\nПодтверждена", fillcolor="#E6EEE9"];
  completed [label="completed\\nПросмотр состоялся", fillcolor="#F3ECE1"]; rejected [label="rejected\\nОтклонена", fillcolor="#F7E8E6"]; cancelled [label="cancelled\\nОтменена", fillcolor="{SAND}"];
  s0 -> new [label="клиент"];
  new -> in_review; new -> confirmed; in_review -> confirmed; confirmed -> confirmed [label="перенос"];
  confirmed -> completed; new -> rejected; in_review -> rejected; confirmed -> rejected;
  new -> cancelled [label="клиент", style=dashed]; in_review -> cancelled [style=dashed]; confirmed -> cancelled [style=dashed];
}}''')
render("12_states_property", f'''digraph G {{ {COMMON} {STATE}
  draft [label="draft\\nЧерновик"]; moderation [label="moderation\\nНа модерации"]; published [label="published\\nОпубликован", fillcolor="#E6EEE9"];
  rejected [label="rejected\\nОтклонён", fillcolor="#F7E8E6"]; reserved [label="reserved\\nЗабронирован"]; sold [label="sold\\nПродан", fillcolor="#F3ECE1"];
  rented [label="rented\\nСдан в аренду", fillcolor="#F3ECE1"]; archived [label="archived\\nАрхивирован", fillcolor="{SAND}"];
  s0 -> draft; s0 -> moderation;
  draft -> moderation; moderation -> draft; moderation -> published [label="администратор"]; moderation -> rejected [label="администратор"];
  rejected -> moderation; published -> reserved; reserved -> published; published -> sold; published -> rented; reserved -> sold; reserved -> rented;
  sold -> published; rented -> published; published -> archived; archived -> draft; draft -> archived;
}}''')

# ---------------------------------------------------------------- 7. Слои backend (для презентации/приложения)
render("13_backend_layers", f'''digraph G {{ {COMMON}
  rankdir=TB; nodesep=0.2; ranksep=0.25;
  node [shape=box, style="rounded,filled", fillcolor="{MILK}", fontsize=15, margin="0.15,0.08", width=3.6];
  r [label="HTTP-запрос\\nGET /api/properties?deal=sale", fillcolor="{SAND}"];
  i [label="index.php\\nCORS, заголовки"];
  a [label="AuthMiddleware\\nCsrfMiddleware"];
  rt [label="Router\\nroutes/api.php"];
  c [label="PropertyController\\n::index()"];
  s [label="PropertyService"];
  p [label="PropertyRepository\\n::search()"];
  db [label="MySQL", shape=cylinder, fillcolor="{FOREST}", fontcolor="white"];
  j [label="JSON: data + meta", fillcolor="{SAND}"];
  r -> i -> a -> rt -> c -> s -> p -> db; c -> j [style=dashed];
}}''')
print("done")


# ---------------------------------------------------------------- 8. Схематическая структура страниц (реконструкция по готовому интерфейсу)
from PIL import Image, ImageDraw, ImageFont

FONT_PATH = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"
FONT_BOLD = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"


def wireframe(name, title, blocks, size=(1600, 1000)):
    img = Image.new("RGB", size, "white")
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype(FONT_PATH, 31)
    fb = ImageFont.truetype(FONT_BOLD, 34)
    d.text((40, 24), title, font=fb, fill=INK)
    for x, y, w, h, label, fill in blocks:
        d.rounded_rectangle([x, y, x + w, y + h], radius=10, outline=INK, width=3, fill=fill)
        lines = label.split("\n")
        ty = y + h / 2 - len(lines) * 19
        for ln in lines:
            tw = d.textlength(ln, font=f)
            d.text((x + (w - tw) / 2, ty), ln, font=f, fill=INK if fill != INK else "white")
            ty += 38
    img.save(os.path.join(OUT, name + ".png"))
    print("ok", name)


wireframe("14_wireframe_catalog", "Каталог: схематическая структура страницы (≥ 1024 px)", [
    (40, 80, 1520, 70, "Шапка: логотип · навигация · избранное · уведомления · вход / меню пользователя", SAND),
    (40, 170, 1520, 110, "Заголовок раздела «Купить / Аренда / Каталог недвижимости»\nи число найденных объектов", MILK),
    (40, 300, 360, 600, "Панель фильтров\n(закреплена при прокрутке)\n\nпоиск · тип сделки\nтип · район\nцена · комнаты\nплощадь · этаж\nремонт · мебель\nгод · доступность\n\n«Сбросить фильтры»", MILK),
    (420, 300, 1140, 70, "Сортировка · переключатель «Сетка / Список / Карта»", SAND),
    (420, 385, 1140, 50, "Активные фильтры в виде «чипов» с кнопкой удаления", "white"),
    (420, 450, 360, 300, "Карточка\nфото · статус · ♥\nцена (KGS/USD)\nназвание · адрес\nкомнаты · м² · этаж", "white"),
    (810, 450, 360, 300, "Карточка", "white"),
    (1200, 450, 360, 300, "Карточка", "white"),
    (420, 770, 1140, 60, "…ещё карточки (по 12 на страницу)", "white"),
    (420, 845, 1140, 55, "Пагинация", SAND),
])
wireframe("15_wireframe_property", "Страница объекта: схематическая структура (≥ 1024 px)", [
    (40, 80, 1520, 70, "Шапка сайта", SAND),
    (40, 170, 1520, 60, "«Хлебные крошки»: Каталог / Категория / Район", "white"),
    (40, 245, 1060, 110, "Тип сделки и статус · заголовок объекта\nадрес и район", MILK),
    (1120, 245, 440, 110, "В избранное · Поделиться\n(Редактировать — владельцу)", "white"),
    (40, 375, 960, 300, "Главное фото\n(открывает полноэкранную галерею)", MILK),
    (1020, 375, 540, 140, "Фото 2", MILK),
    (1020, 535, 540, 140, "Фото 3 · «+N фото»", MILK),
    (40, 695, 1000, 270, "Характеристики (сетка) · Описание\nУдобства · Карта расположения", "white"),
    (1060, 695, 500, 150, "Цена и пересчёт в USD/KGS\n«Записаться на просмотр»", INK),
    (1060, 860, 500, 105, "Карточка риелтора\nтелефон · WhatsApp · email", MILK),
])
