"""
Упрощённые схемы для отчёта и презентации в виде «фотографии тетрадного листа».

  python3 coursework/generation/handdraw.py

Схема рисуется в Graphviz рукописным шрифтом Caveat (файлы Caveat-*.ttf должны быть
установлены в ~/.fonts), после чего обрабатывается в Pillow/NumPy:
лёгкое искривление линий, клетчатая бумага, синие «чернила», поворот, неравномерное
освещение и шум, как у снимка телефоном.
Результат: coursework/diagrams/hand_*.jpg
"""
import os
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "diagrams")
TMP = os.path.join(HERE, "cache", "hand")
os.makedirs(TMP, exist_ok=True)

FONT = "Caveat"
DPI = 200

GRAPH = f'fontname="{FONT}" bgcolor="white" pad="0.15" nodesep="0.35" ranksep="0.45"'
NODE = f'fontname="{FONT}" fontsize=20 shape=box penwidth=1.6 color=black margin="0.14,0.06"'
EDGE = f'fontname="{FONT}" fontsize=17 penwidth=1.5 arrowhead=vee arrowsize=0.9 color=black'


def head(rankdir="TB", extra=""):
    return f"digraph G {{\n graph [{GRAPH} rankdir={rankdir} {extra}];\n node [{NODE}];\n edge [{EDGE}];\n"


# ------------------------------------------------------------------ схемы
def actor_png():
    """Человечек для диаграммы вариантов использования."""
    path = os.path.join(TMP, "actor.png")
    im = Image.new("RGB", (110, 170), "white")
    d = ImageDraw.Draw(im)
    w = 5
    d.ellipse((36, 6, 74, 44), outline="black", width=w)
    d.line((55, 44, 55, 108), fill="black", width=w)
    d.line((18, 68, 92, 68), fill="black", width=w)
    d.line((55, 108, 22, 162), fill="black", width=w)
    d.line((55, 108, 88, 162), fill="black", width=w)
    im.save(path, dpi=(DPI, DPI))
    return path


def dot_architecture():
    return head("TB", 'ranksep="0.55"') + """
 user [label="Пользователь\\n(браузер на ПК или телефоне)" shape=box style=rounded];
 front [label="Клиентская часть\\nNext.js + React + TypeScript\\n(страницы, формы, карта)"];
 back [label="Серверная часть\\nPHP 8, REST API\\n(index.php → проверки → контроллер\\n→ сервис → репозиторий)"];
 db [label="База данных MySQL\\n«estatehub», 17 таблиц" shape=cylinder];
 files [label="Папка uploads\\n(фотографии)" shape=folder];
 user -> front [label="  открывает сайт"];
 front -> back [label="  HTTP-запросы, JSON\\n  (cookie с JWT)" dir=both];
 back -> db [label="  SQL через PDO" dir=both];
 back -> files [label=" сохраняет фото" style=dashed];
 {rank=same; db; files}
}"""


def dot_sitemap():
    return head("LR", 'ranksep="0.6" nodesep="0.12"') + """
 node [fontsize=19 margin="0.10,0.04"];
 home [label="Главная" penwidth=2.2];
 cat [label="Каталог"]; card [label="Страница объекта"];
 rlt [label="Риелторы"]; ab [label="О нас, контакты"]; login [label="Вход / регистрация"];
 acc [label="Личный кабинет"]; rc [label="Кабинет риелтора"]; adm [label="Панель админа"];
 node [shape=plaintext margin=0 fontsize=18];
 acc_l [label="профиль\\lизбранное\\lмои заявки\\lистория, уведомления\\l"];
 rc_l [label="мои объявления\\lновое объявление\\lзаявки клиентов\\lкалендарь, аналитика\\l"];
 adm_l [label="пользователи\\lмодерация\\lрайоны, категории\\lстатистика, настройки\\l"];
 home -> cat -> card;
 home -> rlt; home -> ab; home -> login;
 login -> acc; login -> rc; login -> adm;
 acc -> acc_l [arrowhead=none style=dashed];
 rc -> rc_l [arrowhead=none style=dashed];
 adm -> adm_l [arrowhead=none style=dashed];
}"""


def dot_usecase():
    a = actor_png()
    return head("LR", 'ranksep="1.1" nodesep="0.18"') + f"""
 node [shape=ellipse fontsize=18 margin="0.05,0.02"];
 edge [arrowhead=none penwidth=1.3];
 v [label="Посетитель" image="{a}" shape=none labelloc=b imagepos=tc height=1.4 fontsize=21];
 r [label="Риелтор" image="{a}" shape=none labelloc=b imagepos=tc height=1.4 fontsize=21];
 ad [label="Администратор" image="{a}" shape=none labelloc=b imagepos=tc height=1.4 fontsize=21];
 u1 [label="Искать и фильтровать объекты"];
 u2 [label="Смотреть карточку и фото"];
 u3 [label="Добавлять в избранное"];
 u4 [label="Записаться на просмотр"];
 u5 [label="Вести свои объявления"];
 u6 [label="Обрабатывать заявки"];
 u7 [label="Модерировать объявления"];
 u8 [label="Управлять пользователями"];
 v -> u1; v -> u2; v -> u3; v -> u4;
 r -> u5; r -> u6;
 ad -> u7; ad -> u8;
 r -> v [arrowhead=empty style=dashed constraint=false];
 ad -> r [arrowhead=empty style=dashed constraint=false];
 {{rank=same; v; r; ad}}
}}"""


def tbl(name, fields):
    rows = "".join(f'<TR><TD ALIGN="LEFT" BORDER="0">{f}</TD></TR>' for f in fields)
    return (f'<<TABLE BORDER="2" CELLBORDER="0" CELLSPACING="0" CELLPADDING="3">'
            f'<TR><TD BORDER="1" SIDES="B"><B>{name}</B></TD></TR>{rows}</TABLE>>')


def dot_er():
    t = {
        "roles": ["id (PK)", "slug"],
        "users": ["id (PK)", "role_id (FK)", "name, email", "password_hash", "status"],
        "districts": ["id (PK)", "name"],
        "property_types": ["id (PK)", "name"],
        "properties": ["id (PK)", "realtor_id (FK)", "district_id (FK)", "property_type_id (FK)", "deal_type, price,", "currency, status"],
        "property_images": ["id (PK)", "property_id (FK)", "path, is_cover"],
        "favorites": ["id (PK)", "user_id (FK)", "property_id (FK)"],
        "viewing_requests": ["id (PK)", "property_id (FK)", "user_id (FK)", "realtor_id (FK)", "preferred_date,", "preferred_time, status"],
    }
    nodes = "\n".join(f' {k} [shape=plaintext margin=0 fontsize=18 label={tbl(k, v)}];' for k, v in t.items())
    return head("LR", 'ranksep="0.7" nodesep="0.3"') + nodes + """
 edge [arrowhead=crow arrowsize=1.1 fontsize=17];
 roles -> users [taillabel="1" headlabel="N"];
 users -> properties [taillabel="1" headlabel="N"];
 districts -> properties [taillabel="1" headlabel="N"];
 property_types -> properties [taillabel="1" headlabel="N"];
 properties -> property_images [taillabel="1" headlabel="N"];
 users -> favorites [taillabel="1" headlabel="N"];
 properties -> favorites [taillabel="1" headlabel="N"];
 users -> viewing_requests [taillabel="1" headlabel="N"];
 properties -> viewing_requests [taillabel="1" headlabel="N"];
 {rank=same; roles; districts; property_types}
 {rank=same; users; properties}
 {rank=same; favorites; viewing_requests; property_images}
}"""


def dot_flow_request():
    return head("TB", 'ranksep="0.32" nodesep="0.5"') + """
 node [fontsize=23];
 edge [fontsize=20];
 s [label="Начало" shape=oval];
 f [label="Клиент заполняет форму:\\nтелефон, дата, время"];
 q1 [label="Вошёл\\nв аккаунт?" shape=diamond margin="0.02,0.02"];
 lg [label="Переход на\\nстраницу входа"];
 send [label="POST /api/viewing-requests"];
 q2 [label="Объект можно\\nзабронировать?" shape=diamond margin="0.02,0.02"];
 q3 [label="Время в будущем\\nи с 8:00 до 21:00?" shape=diamond margin="0.02,0.02"];
 q4 [label="Уже есть\\nактивная заявка?" shape=diamond margin="0.02,0.02"];
 err [label="Показать ошибку\\n(409 или 422)"];
 save [label="Сохранить заявку\\nсо статусом «new»"];
 ntf [label="Уведомление риелтору"];
 e [label="Конец" shape=oval];
 s -> f -> q1;
 q1 -> lg [label=" нет"]; q1 -> send [label=" да"];
 lg -> f [style=dashed constraint=false];
 send -> q2;
 q2 -> err [label=" нет"]; q2 -> q3 [label=" да"];
 q3 -> err [label=" нет"]; q3 -> q4 [label=" да"];
 q4 -> err [label=" да"]; q4 -> save [label=" нет"];
 save -> ntf -> e;
 err -> e;
 {rank=same; q1; lg}
}"""


def dot_states():
    return head("LR", 'ranksep="0.55" nodesep="0.35"') + """
 node [shape=box style=rounded fontsize=19];
 st [label="" shape=circle style=filled fillcolor=black width=0.18];
 n [label="new\\nновая"]; rv [label="in_review\\nна рассмотрении"];
 c [label="confirmed\\nподтверждена"]; d [label="completed\\nпросмотр прошёл"];
 rj [label="rejected\\nотклонена"]; cn [label="cancelled\\nотменена клиентом"];
 st -> n; n -> rv; n -> c; rv -> c; c -> d;
 n -> rj; rv -> rj; c -> rj;
 n -> cn [style=dashed]; rv -> cn [style=dashed]; c -> cn [style=dashed];
 {rank=same; rj; cn}
}"""


DIAGRAMS = {
    "hand_architecture": dot_architecture,
    "hand_sitemap": dot_sitemap,
    "hand_usecase": dot_usecase,
    "hand_er": dot_er,
    "hand_flow_request": dot_flow_request,
    "hand_states": dot_states,
}


# ------------------------------------------------------------------ эффект фотографии
def smooth_noise(h, w, cell, rng):
    small = rng.standard_normal((h // cell + 3, w // cell + 3)).astype(np.float32)
    im = Image.fromarray(small, mode="F").resize((w + 3 * cell, h + 3 * cell), Image.BICUBIC)
    return np.asarray(im)[:h, :w]


def wobble(ink, rng, amp=3.2, cell=90):
    """Искривление линий: сдвиг пикселей по плавному случайному полю."""
    h, w = ink.shape
    dx = smooth_noise(h, w, cell, rng) * amp
    dy = smooth_noise(h, w, cell, rng) * amp
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    sx = np.clip(xx + dx, 0, w - 1).astype(np.int32)
    sy = np.clip(yy + dy, 0, h - 1).astype(np.int32)
    return ink[sy, sx]


def paper(w, h, rng, step=40):
    base = np.zeros((h, w, 3), np.float32)
    base[:] = (243, 241, 233)
    grid = np.zeros((h, w), np.float32)
    off = rng.integers(0, step)
    for x in range(off, w, step):
        grid[:, x] = 1
    for y in range(off, h, step):
        grid[y, :] = 1
    g = Image.fromarray((grid * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
    grid = np.asarray(g).astype(np.float32) / 255 * 1.6
    grid = np.clip(grid, 0, 1)[..., None]
    line = np.array((150, 185, 215), np.float32)
    base = base * (1 - 0.55 * grid) + line * 0.55 * grid
    fibers = smooth_noise(h, w, 6, rng)[..., None] * 2.5
    return base + fibers


def photo(src_png, out_jpg, seed, angle):
    rng = np.random.default_rng(seed)
    g = np.asarray(Image.open(src_png).convert("L")).astype(np.float32) / 255
    ink = 1 - g
    m = 90
    ink = np.pad(ink, ((m, m), (m, m)))
    ink = wobble(ink, rng)
    ink = np.asarray(Image.fromarray((ink * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32) / 255
    ink = np.clip(ink * 1.15, 0, 1)
    h, w = ink.shape
    pen_var = 0.85 + 0.15 * np.clip(smooth_noise(h, w, 40, rng), -1, 1)
    ink = ink * pen_var
    base = paper(w, h, rng)
    pen = np.array((28, 42, 120), np.float32)
    img = base * (1 - ink[..., None]) + pen * ink[..., None]

    # освещение: от левого верхнего угла к правому нижнему + виньетка
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    light = 1.03 - 0.13 * (xx / w * 0.6 + yy / h * 0.4)
    cx, cy = w * 0.45, h * 0.42
    r = np.sqrt(((xx - cx) / w) ** 2 + ((yy - cy) / h) ** 2)
    light *= 1 - 0.22 * np.clip(r - 0.25, 0, 1) ** 1.5
    img = img * light[..., None]
    img *= np.array((1.0, 0.985, 0.95), np.float32)  # тёплый оттенок комнатного света
    img += rng.normal(0, 3.2, img.shape).astype(np.float32)
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))

    im = im.rotate(angle, resample=Image.BICUBIC, expand=False, fillcolor=(120, 110, 95))
    k = int(abs(np.sin(np.radians(angle))) * max(w, h)) + 8
    im = im.crop((k, k, w - k, h - k))
    im = im.filter(ImageFilter.GaussianBlur(0.55))
    im.save(out_jpg, quality=82)
    return im.size


def render(name, dot_src, seed, angle):
    dot_file = os.path.join(TMP, name + ".dot")
    png = os.path.join(TMP, name + ".png")
    with open(dot_file, "w", encoding="utf-8") as f:
        f.write(dot_src)
    subprocess.run(["dot", "-Tpng", f"-Gdpi={DPI}", dot_file, "-o", png], check=True)
    out = os.path.join(OUT, name + ".jpg")
    size = photo(png, out, seed, angle)
    print(f"{name}: {size[0]}x{size[1]}")


# ------------------------------------------------------------------ эскизы страниц (PIL)
def wireframes_png():
    from PIL import ImageFont
    W, Hh = 2300, 1500
    im = Image.new("RGB", (W, Hh), "white")
    d = ImageDraw.Draw(im)
    fpath = os.path.expanduser("~/.fonts/Caveat-Regular.ttf")
    f = ImageFont.truetype(fpath, 46)
    fb = ImageFont.truetype(os.path.expanduser("~/.fonts/Caveat-Bold.ttf"), 58)
    fs = ImageFont.truetype(fpath, 38)
    k = "black"

    def box(x1, y1, x2, y2, w=4):
        d.rectangle((x1, y1, x2, y2), outline=k, width=w)

    def img(x1, y1, x2, y2):
        box(x1, y1, x2, y2)
        d.line((x1, y1, x2, y2), fill=k, width=2)
        d.line((x1, y2, x2, y1), fill=k, width=2)

    def lines(x, y, w, n, step=34):
        for i in range(n):
            d.line((x, y + i * step, x + w * (0.95 if i % 2 else 0.7), y + i * step), fill=k, width=3)

    def page(ox, title):
        d.text((ox + 20, 20), title, font=fb, fill=k)
        box(ox, 100, ox + 1060, 1460, 5)
        box(ox, 100, ox + 1060, 190)
        d.text((ox + 25, 115), "EstateHub", font=f, fill=k)
        d.text((ox + 330, 122), "Купить  Аренда  Риелторы", font=fs, fill=k)
        d.ellipse((ox + 960, 120, ox + 1010, 170), outline=k, width=3)

    # каталог
    ox = 40
    page(ox, "1) Каталог")
    box(ox + 25, 215, ox + 300, 1430)
    d.text((ox + 45, 225), "Фильтры", font=f, fill=k)
    for i, t in enumerate(["сделка", "район", "цена", "комнаты", "площадь", "ремонт"]):
        y = 310 + i * 150
        d.text((ox + 45, y), t, font=fs, fill=k)
        box(ox + 45, y + 55, ox + 280, y + 105, 3)
    box(ox + 325, 215, ox + 1035, 285)
    d.text((ox + 340, 225), "сортировка v      сетка | список | карта", font=fs, fill=k)
    for r in range(2):
        for c in range(3):
            x = ox + 325 + c * 240
            y = 310 + r * 520
            box(x, y, x + 220, y + 480)
            img(x + 12, y + 12, x + 208, y + 220)
            lines(x + 18, y + 260, 180, 5)
            hx, hy = x + 175, y + 435
            d.line((hx - 18, hy - 8, hx, hy + 14, hx + 18, hy - 8), fill=k, width=3)
            d.arc((hx - 20, hy - 20, hx, hy), 150, 360, fill=k, width=3)
            d.arc((hx, hy - 20, hx + 20, hy), 180, 30, fill=k, width=3)
    d.text((ox + 520, 1360), "‹  1  2  3  ›", font=f, fill=k)

    # страница объекта
    ox = 1200
    page(ox, "2) Страница объекта")
    d.text((ox + 25, 210), "Название объекта, адрес", font=f, fill=k)
    img(ox + 25, 290, ox + 640, 730)
    img(ox + 660, 290, ox + 1035, 505)
    img(ox + 660, 515, ox + 1035, 730)
    box(ox + 660, 760, ox + 1035, 1130)
    d.text((ox + 680, 775), "Цена $ / сом", font=f, fill=k)
    lines(ox + 685, 870, 320, 3)
    box(ox + 685, 1010, ox + 1010, 1095, 4)
    d.text((ox + 700, 1020), "Записаться", font=f, fill=k)
    d.text((ox + 25, 760), "Характеристики", font=f, fill=k)
    lines(ox + 30, 840, 590, 6)
    d.text((ox + 25, 1060), "Карта", font=f, fill=k)
    box(ox + 25, 1130, ox + 1035, 1430)
    d.ellipse((ox + 500, 1250, ox + 540, 1290), outline=k, width=4)
    d.line((ox + 520, 1290, ox + 520, 1330), fill=k, width=4)
    path = os.path.join(TMP, "hand_wireframes.png")
    im.save(path)
    return path


ANGLES = [-1.1, 0.8, -0.6, 1.0, -0.9, 0.7]

if __name__ == "__main__":
    for i, (name, fn) in enumerate(DIAGRAMS.items()):
        render(name, fn(), seed=11 + i, angle=ANGLES[i])
    size = photo(wireframes_png(), os.path.join(OUT, "hand_wireframes.jpg"), seed=99, angle=-0.8)
    print("hand_wireframes:", size)
