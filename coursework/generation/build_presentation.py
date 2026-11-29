"""
Презентация для защиты EstateHub_Presentation.pptx (15 слайдов, 16:9).
Первый слайд — официальный шаблон «Титульный слайд презентации ПКС.pptx» с заполненной темой.
Остальные слайды — в палитре сайта (#F8F7F4, #172D26, #285B48, #B89B72, #FFFFFF).

  python3 coursework/generation/build_presentation.py
"""
import json
import os
import subprocess

from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Emu, Inches, Pt

HERE = os.path.dirname(os.path.abspath(__file__))
CW = os.path.dirname(HERE)
SHOT = os.path.join(CW, "screenshots")
DIAG = os.path.join(CW, "diagrams")
CACHE = os.path.join(HERE, "cache")
os.makedirs(CACHE, exist_ok=True)
OUT = os.path.join(CW, "EstateHub_Presentation.pptx")

MILK = RGBColor(0xF8, 0xF7, 0xF4)
INK = RGBColor(0x17, 0x2D, 0x26)
FOREST = RGBColor(0x28, 0x5B, 0x48)
GOLD = RGBColor(0xB8, 0x9B, 0x72)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
MUTED = RGBColor(0x5F, 0x66, 0x62)
SAND = RGBColor(0xEF, 0xEC, 0xE6)
LINE = RGBColor(0xE3, 0xDF, 0xD7)

HEAD_FONT = "Times New Roman"
BODY_FONT = "Arial"

E2E = json.load(open(os.path.join(HERE, "evidence", "e2e_results.json"), encoding="utf-8"))
API_PASSED = open(os.path.join(HERE, "evidence", "api_tests.txt"), encoding="utf-8").read().count("✓")


def jpg(path, max_w=2000):
    """Сжатая копия скриншота для презентации."""
    name = os.path.splitext(os.path.basename(path))[0] + ".jpg"
    out = os.path.join(CACHE, name)
    if not os.path.exists(out):
        im = Image.open(path).convert("RGB")
        if im.width > max_w:
            im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
        im.save(out, quality=86, optimize=True)
    return out


def S(name):
    return jpg(os.path.join(SHOT, name))


def D(name):
    return os.path.join(DIAG, name)


# ------------------------------------------------------------------ примитивы
def bg(slide, color):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color


def box(slide, x, y, w, h, fill=None, line=None, shape=MSO_SHAPE.RECTANGLE, radius=None):
    s = slide.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    if fill is None:
        s.fill.background()
    else:
        s.fill.solid()
        s.fill.fore_color.rgb = fill
    if line is None:
        s.line.fill.background()
    else:
        s.line.color.rgb = line
        s.line.width = Pt(1)
    s.shadow.inherit = False
    if radius is not None and shape == MSO_SHAPE.ROUNDED_RECTANGLE:
        s.adjustments[0] = radius
    return s


def text(slide, x, y, w, h, paragraphs, size=20, color=INK, font=BODY_FONT, bold=False, align=PP_ALIGN.LEFT,
         anchor=MSO_ANCHOR.TOP, spacing=1.1, space_after=6, bullet=None):
    """paragraphs: строка или список строк; **жирный** внутри строки поддерживается."""
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = Inches(0.02)
    tf.margin_top = tf.margin_bottom = Inches(0.02)
    tf.vertical_anchor = anchor
    if isinstance(paragraphs, str):
        paragraphs = [paragraphs]
    for i, ptxt in enumerate(paragraphs):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = spacing
        p.space_after = Pt(space_after)
        parts = ptxt.split("**")
        if bullet:
            r = p.add_run()
            r.text = bullet + " "
            r.font.size = Pt(size)
            r.font.name = font
            r.font.color.rgb = GOLD
            r.font.bold = True
        for k, part in enumerate(parts):
            if not part:
                continue
            r = p.add_run()
            r.text = part
            r.font.size = Pt(size)
            r.font.name = font
            r.font.bold = bold or (k % 2 == 1)
            r.font.color.rgb = color
    return tb


def picture(slide, path, x, y, w=None, h=None, border=True):
    """Вставка изображения с сохранением пропорций в рамку w×h (дюймы)."""
    iw, ih = Image.open(path).size
    if w and h:
        k = min(w / iw, h / ih)
        pw, ph = iw * k, ih * k
        x += (w - pw) / 2
        y += (h - ph) / 2
    elif w:
        pw, ph = w, ih * w / iw
    else:
        pw, ph = iw * h / ih, h
    pic = slide.shapes.add_picture(path, Inches(x), Inches(y), Inches(pw), Inches(ph))
    if border:
        pic.line.color.rgb = LINE
        pic.line.width = Pt(1)
    return pic, (x, y, pw, ph)


def header(slide, num, title, eyebrow=None, dark=False):
    color = WHITE if dark else INK
    if eyebrow:
        text(slide, 0.6, 0.38, 9, 0.35, eyebrow.upper(), size=14, color=GOLD, bold=True)
    text(slide, 0.6, 0.62, 12.1, 0.75, title, size=32, color=color, font=HEAD_FONT, bold=True)
    ln = slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(0.6), Inches(1.42), Inches(1.6), Inches(1.42))
    ln.line.color.rgb = GOLD
    ln.line.width = Pt(2.25)
    text(slide, 12.0, 7.0, 0.8, 0.3, str(num), size=12, color=GOLD if dark else MUTED, align=PP_ALIGN.RIGHT)
    text(slide, 0.6, 7.0, 6, 0.3, "EstateHub · веб-портал агентства недвижимости", size=12, color=GOLD if dark else MUTED)


def caption(slide, x, y, w, t, size=16, color=MUTED, align=PP_ALIGN.CENTER):
    text(slide, x, y, w, 0.4, t, size=size, color=color, align=align)


def pill(slide, x, y, w, t, fill=WHITE, color=INK, size=18, h=0.5):
    b = box(slide, x, y, w, h, fill=fill, line=LINE, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.25)
    tf = b.text_frame
    tf.margin_left = tf.margin_right = Inches(0.08)
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = t
    r.font.size = Pt(size)
    r.font.name = BODY_FONT
    r.font.color.rgb = color
    return b


def blank(prs, color=MILK):
    s = prs.slides.add_slide(prs.slide_layouts[0])
    for ph in list(s.placeholders):
        ph._element.getparent().remove(ph._element)
    bg(s, color)
    return s


# ------------------------------------------------------------------ сборка
def build():
    prs = Presentation(os.path.join(HERE, "templates", "title_slide_template.pptx"))

    # ---------------- 1. Титульный слайд (официальный шаблон)
    s1 = prs.slides[0]
    for sh in s1.shapes:
        if not sh.has_text_frame:
            continue
        for p in sh.text_frame.paragraphs:
            for r in p.runs:
                if r.text.startswith("«____"):
                    r.text = "«Веб-портал агентства недвижимости EstateHub»"
                    r.font.size = Pt(16)
                if "системтах" in r.text:
                    r.text = r.text.replace("системтах", "системах")
                if r.text == "студент(ка) ":
                    r.text = "студент "
                if r.text == "П":
                    r.text = ""
                if r.text == "КС-__-__":
                    r.text = "ПКС-1-24"
                if r.text == "_____ курса, ":
                    r.text = "3 курса, "

    names = iter(["Шекербеков Максат Бактыбекович", "Эрнистова А.Э."])
    for sh in sorted([x for x in s1.shapes if x.has_text_frame], key=lambda x: x.left):
        for p in sh.text_frame.paragraphs:
            for r in p.runs:
                if r.text == "Фамилия, имя, отчество":
                    r.text = next(names)

    # ---------------- 2. Актуальность
    s = blank(prs)
    header(s, 2, "Актуальность темы", "Почему это важно")
    text(s, 0.6, 1.7, 5.6, 4.6, [
        "Рынок недвижимости переходит в онлайн: клиенты ищут жильё на сайтах, а не по объявлениям на столбах",
        "Поиск подходящего объекта занимает много времени: неактуальные объявления, нет единых фильтров",
        "Риелторы ведут заявки вручную — в телефоне и мессенджерах",
        "Онлайн-запись на просмотр со статусом удобна клиенту и агентству",
    ], size=20, bullet="—", space_after=10)
    # схема: традиционно vs автоматизированно
    def flow_col(x, title_t, steps, fill, tcolor):
        box(s, x, 1.75, 3.0, 4.95, fill=fill, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.06)
        text(s, x + 0.2, 1.9, 2.6, 0.45, title_t, size=20, color=tcolor, bold=True, align=PP_ALIGN.CENTER)
        for i, st in enumerate(steps):
            y = 2.5 + i * 1.03
            pill(s, x + 0.2, y, 2.6, st, fill=WHITE, size=16, h=0.72)
            if i < len(steps) - 1:
                a = s.shapes.add_shape(MSO_SHAPE.DOWN_ARROW, Inches(x + 1.4), Inches(y + 0.74), Inches(0.2), Inches(0.26))
                a.fill.solid()
                a.fill.fore_color.rgb = GOLD
                a.line.fill.background()
    flow_col(6.5, "Традиционно", ["Звонок по объявлению", "Уточнение актуальности", "Согласование времени", "Запись в блокноте"], SAND, INK)
    flow_col(9.75, "EstateHub", ["Фильтры и карта", "Карточка объекта", "Онлайн-заявка", "Статус в кабинете"], FOREST, WHITE)

    # ---------------- 3. Цель и задачи
    s = blank(prs)
    header(s, 3, "Цель и задачи", "Курсовой проект")
    b = box(s, 0.6, 1.75, 12.1, 1.25, fill=INK, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.08)
    text(s, 0.85, 1.85, 11.6, 1.1, "**Цель:** разработать веб-портал агентства недвижимости для удобного поиска объектов, управления объявлениями и автоматизации взаимодействия посетителей и риелторов",
         size=21, color=WHITE, anchor=MSO_ANCHOR.MIDDLE)
    tasks = [
        ("01", "Проанализировать предметную область и аналоги"),
        ("02", "Спроектировать архитектуру, роли и базу данных MySQL"),
        ("03", "Реализовать REST API на PHP с авторизацией и ролями"),
        ("04", "Создать каталог с фильтрами, картой и фотогалереей"),
        ("05", "Реализовать избранное, заявки и кабинеты риелтора и администратора"),
        ("06", "Протестировать функции, API и адаптивность"),
    ]
    for i, (n, t) in enumerate(tasks):
        col, row = i % 2, i // 2
        x, y = 0.6 + col * 6.15, 3.3 + row * 1.2
        text(s, x, y, 0.8, 0.6, n, size=28, color=GOLD, font=HEAD_FONT, bold=True)
        text(s, x + 0.85, y + 0.05, 5.0, 1.0, t, size=20)

    # ---------------- 4. Анализ предметной области
    s = blank(prs)
    header(s, 4, "Анализ предметной области", "Рынок и аналоги")
    text(s, 0.6, 1.7, 4.6, 0.45, "Целевая аудитория", size=22, bold=True, color=FOREST)
    text(s, 0.6, 2.2, 4.6, 2.6, ["Покупатели и арендаторы", "Риелторы агентства", "Администратор платформы"], size=20, bullet="—", space_after=8)
    text(s, 0.6, 3.9, 4.6, 0.45, "Особенности рынка", size=22, bold=True, color=FOREST)
    text(s, 0.6, 4.4, 4.6, 2.4, ["Цены в USD и KGS", "Продажа и аренда", "Ручная запись на просмотр"], size=20, bullet="—", space_after=8)
    rows = [
        ["Критерий", "House.kg", "Lalafo", "ЦИАН", "Zillow", "EstateHub"],
        ["Фильтры", "+", "н/д", "+", "+", "+"],
        ["Избранное", "+", "н/д", "+", "+", "+"],
        ["Карта", "н/д", "н/д", "+", "+", "+"],
        ["Запись на просмотр", "н/д", "чат", "±", "+", "+"],
        ["Кабинет риелтора", "н/д", "+", "+", "+", "+"],
    ]
    tbl = s.shapes.add_table(len(rows), 6, Inches(5.5), Inches(1.75), Inches(7.2), Inches(3.6)).table
    widths = [1.9, 1.2, 0.95, 0.85, 0.95, 1.35]
    for i, w in enumerate(widths):
        tbl.columns[i].width = Inches(w)
    for r_i, row in enumerate(rows):
        for c_i, val in enumerate(row):
            cell = tbl.cell(r_i, c_i)
            cell.fill.solid()
            cell.fill.fore_color.rgb = INK if r_i == 0 else (SAND if c_i == 5 else WHITE)
            tf = cell.text_frame
            tf.margin_left = tf.margin_right = Inches(0.06)
            p = tf.paragraphs[0]
            p.alignment = PP_ALIGN.LEFT if c_i == 0 else PP_ALIGN.CENTER
            run = p.add_run()
            run.text = val
            run.font.size = Pt(18 if r_i else 14)
            run.font.name = BODY_FONT
            run.font.bold = r_i == 0 or c_i == 5
            run.font.color.rgb = WHITE if r_i == 0 else INK
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
    text(s, 5.5, 5.75, 7.2, 1.2, "Вывод: запись на просмотр со статусом подтверждена только у Zillow и частично у ЦИАН; «н/д» — функция не подтверждена в изученных источниках",
         size=18, color=MUTED)

    # ---------------- 5. Технологии
    s = blank(prs)
    header(s, 5, "Используемые технологии", "Реальный стек проекта")
    cols = [
        ("Frontend", FOREST, [("Next.js 15 + React 19", "страницы и маршрутизация"), ("TypeScript", "типизация данных API"), ("Tailwind CSS", "адаптивная вёрстка"),
                              ("TanStack Query, Axios", "запросы к API"), ("Leaflet, Recharts", "карта и графики")]),
        ("Backend", INK, [("PHP 8.2+", "REST API без фреймворка"), ("PDO", "подготовленные запросы"), ("JWT в httpOnly-cookie", "авторизация"),
                          ("Composer", "php-jwt, phpdotenv"), ("Middleware", "CORS, CSRF, роли")]),
        ("Database", GOLD, [("MySQL 8", "17 таблиц, InnoDB"), ("Внешние ключи", "CASCADE / RESTRICT"), ("Индексы", "быстрые фильтры"), ("Транзакции", "объявление + фото")]),
    ]
    for i, (title_t, color, items) in enumerate(cols):
        x = 0.6 + i * 4.1
        hb = box(s, x, 1.75, 3.85, 0.65, fill=color, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.15)
        text(s, x, 1.8, 3.85, 0.55, title_t, size=24, color=WHITE, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
        for k, (name, desc) in enumerate(items):
            y = 2.6 + k * 0.86
            box(s, x, y, 3.85, 0.76, fill=WHITE, line=LINE, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.12)
            text(s, x + 0.15, y + 0.03, 3.6, 0.4, name, size=19, bold=True)
            text(s, x + 0.15, y + 0.38, 3.6, 0.35, desc, size=15, color=MUTED)

    # ---------------- 6. Структура сайта
    s = blank(prs)
    header(s, 6, "Структура сайта", "Карта веб-портала · 35 страниц")
    picture(s, D("02_sitemap.png"), 0.6, 1.65, 8.4, 5.2, border=False)
    text(s, 9.3, 1.9, 3.4, 4.8, [
        "**Публичная часть** — доступна всем",
        "**Личный кабинет** — любой авторизованный",
        "**Кабинет риелтора** — риелтор и администратор",
        "**Админ-панель** — только администратор",
    ], size=20, space_after=14)

    # ---------------- 7. Проектирование
    s = blank(prs)
    header(s, 7, "Проектирование: архитектура", "Клиент-сервер, REST API")
    picture(s, D("01_architecture.png"), 0.6, 1.65, 8.2, 5.25, border=False)
    text(s, 9.1, 1.9, 3.6, 5.0, [
        "Next.js отправляет запросы через Axios",
        "PHP API: index.php → middleware → контроллер → сервис → репозиторий",
        "Данные — в MySQL через PDO",
        "Ответы — JSON с HTTP-кодами",
    ], size=20, bullet="—", space_after=12)

    # ---------------- 8. Главная страница
    s = blank(prs)
    header(s, 8, "Главная страница сайта", "Реальный интерфейс")
    pic, (px, py, pw, ph) = picture(s, S("01_home.png"), 0.6, 1.65, 7.7, None)
    marks = [  # координаты внутри скриншота (доли ширины/высоты)
        (0.30, 0.05, "1"), (0.17, 0.62, "2"),
    ]
    for fx, fy, n in marks:
        c = box(s, px + fx * pw - 0.2, py + fy * ph - 0.2, 0.42, 0.42, fill=GOLD, shape=MSO_SHAPE.OVAL)
        tf = c.text_frame
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        p = tf.paragraphs[0]
        p.alignment = PP_ALIGN.CENTER
        r = p.add_run()
        r.text = n
        r.font.size = Pt(16)
        r.font.bold = True
        r.font.color.rgb = INK
    picture(s, S("02_home_cat.png"), 9.05, 1.65, 3.5, None)
    picture(s, S("02_home_featured.png"), 9.05, 4.35, 3.5, None)
    text(s, 0.6, 6.5, 8.0, 0.4, "1 — навигация   2 — быстрый поиск (сделка, тип, район, цена)", size=16, color=MUTED)
    text(s, 8.9, 3.87, 3.8, 0.4, "3 — категории недвижимости", size=16, color=MUTED, align=PP_ALIGN.CENTER)
    text(s, 8.9, 6.57, 3.8, 0.4, "4 — рекомендуемые объекты", size=16, color=MUTED, align=PP_ALIGN.CENTER)

    # ---------------- 9. Основные функции
    s = blank(prs)
    header(s, 9, "Основные функциональные возможности", "Что умеет портал")
    grid = [
        (S("04_catalog_filtered.png"), "Каталог и фильтрация"),
        (S("07_property_top.png"), "Карточка объекта с галереей"),
        (S("13_favorites.png"), "Избранное"),
        (S("14_request_dialog.png"), "Заявка на просмотр"),
        (S("17_realtor_properties.png"), "Кабинет риелтора"),
        (S("19_realtor_requests.png"), "Обработка заявок"),
    ]
    for i, (path, cap) in enumerate(grid):
        col, row = i % 3, i // 3
        x, y = 0.6 + col * 4.1, 1.7 + row * 2.65
        picture(s, path, x, y, 3.85, 2.15)
        caption(s, x, y + 2.17, 3.85, cap, size=17, color=INK)

    # ---------------- 10. База данных
    s = blank(prs)
    header(s, 10, "База данных MySQL", "17 таблиц · внешние ключи")
    picture(s, D("04b_er_core.png"), 0.6, 1.6, 6.4, 5.35, border=False)
    items = [
        ("users", "пользователи и роли"),
        ("properties", "объекты недвижимости"),
        ("property_images", "фотографии (1 : N)"),
        ("favorites", "избранное (M : N, UNIQUE)"),
        ("viewing_requests", "заявки со статусами"),
        ("property_types, districts", "справочники"),
    ]
    for k, (t, d) in enumerate(items):
        y = 1.75 + k * 0.82
        box(s, 7.3, y, 5.4, 0.72, fill=WHITE, line=LINE, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.12)
        text(s, 7.45, y + 0.04, 5.2, 0.35, t, size=18, bold=True, color=FOREST)
        text(s, 7.45, y + 0.37, 5.2, 0.33, d, size=16, color=MUTED)
    text(s, 7.3, 6.7, 5.4, 0.35, "CASCADE для фото, избранного и заявок", size=15, color=MUTED)

    # ---------------- 11. Адаптивность
    s = blank(prs)
    header(s, 11, "Адаптивность и интерфейс", "6 разрешений — без горизонтальной прокрутки")
    picture(s, jpg(os.path.join(SHOT, "35_adaptive_1920.png")), 0.6, 1.75, 7.0, 4.4)
    caption(s, 0.6, 6.2, 7.0, "Компьютер · 1920 × 1080", size=17, color=INK)
    picture(s, jpg(os.path.join(SHOT, "36_tablet_home.png")), 7.85, 1.75, 2.9, 4.4)
    caption(s, 7.85, 6.2, 2.9, "Планшет · 768", size=17, color=INK)
    picture(s, S("34_mobile_property.png"), 10.95, 1.75, 1.8, 4.4)
    caption(s, 10.7, 6.2, 2.3, "Смартфон · 390", size=17, color=INK)

    # ---------------- 12. Тестирование
    s = blank(prs)
    header(s, 12, "Тестирование", "Только подтверждённые результаты")
    pick = {2: "Авторизация", 5: "Поиск", 6: "Фильтрация по цене", 9: "Избранное", 11: "Заявка на просмотр", 17: "Сохранение в MySQL", 18: "Мобильная версия"}
    res = {t["n"]: t for t in E2E["results"]}
    rows = [["Проверка", "Результат"]] + [[name, res[n]["status"]] for n, name in pick.items()]
    tbl = s.shapes.add_table(len(rows), 2, Inches(0.6), Inches(1.75), Inches(6.6), Inches(4.9)).table
    tbl.columns[0].width = Inches(4.4)
    tbl.columns[1].width = Inches(2.2)
    for r_i, row in enumerate(rows):
        for c_i, val in enumerate(row):
            cell = tbl.cell(r_i, c_i)
            cell.fill.solid()
            cell.fill.fore_color.rgb = INK if r_i == 0 else WHITE
            p = cell.text_frame.paragraphs[0]
            p.alignment = PP_ALIGN.LEFT if c_i == 0 else PP_ALIGN.CENTER
            run = p.add_run()
            run.text = ("✓ " + val) if (r_i and c_i == 1 and val == "Пройден") else val
            run.font.size = Pt(19)
            run.font.name = BODY_FONT
            run.font.bold = r_i == 0
            run.font.color.rgb = WHITE if r_i == 0 else (FOREST if c_i == 1 else INK)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
    passed = sum(1 for t in E2E["results"] if t["status"] == "Пройден")
    stats = [(str(API_PASSED), "автотестов API пройдено"), (f"{passed}/18", "сценариев в браузере"), ("6", "разрешений экрана")]
    for k, (big, small) in enumerate(stats):
        y = 1.75 + k * 1.45
        box(s, 7.6, y, 5.1, 1.25, fill=WHITE, line=LINE, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.1)
        text(s, 7.8, y + 0.1, 1.9, 1.05, big, size=36, color=FOREST, font=HEAD_FONT, bold=True, anchor=MSO_ANCHOR.MIDDLE)
        text(s, 9.6, y + 0.1, 3.0, 1.05, small, size=19, anchor=MSO_ANCHOR.MIDDLE)
    text(s, 7.6, 6.15, 5.1, 0.7, "Найдено и исправлено 4 ошибки (выход из кабинета, фильтр «Студия», лимит попыток входа, подписи)", size=15, color=MUTED)

    # ---------------- 13. Результат работы
    s = blank(prs)
    header(s, 13, "Результат работы", "Пользовательская часть и кабинет риелтора")
    picture(s, S("07_property_top.png"), 0.6, 1.7, 5.9, 3.7)
    caption(s, 0.6, 5.45, 5.9, "Страница объекта", size=17, color=INK)
    picture(s, S("16_realtor_dashboard.png"), 6.8, 1.7, 5.9, 3.7)
    caption(s, 6.8, 5.45, 5.9, "Кабинет риелтора", size=17, color=INK)
    feats = ["Каталог и фильтры", "Галерея и карта", "Заявки со статусами", "Избранное", "Модерация", "Статистика"]
    x = 0.6
    for f in feats:
        w = 0.5 + len(f) * 0.1
        pill(s, x, 6.05, w, f, fill=WHITE, size=15, h=0.5)
        x += w + 0.12

    # ---------------- 14. Заключение
    s = blank(prs)
    header(s, 14, "Заключение", "Итоги работы")
    text(s, 0.6, 1.7, 6.1, 0.45, "Цель достигнута", size=24, bold=True, color=FOREST)
    text(s, 0.6, 2.25, 6.1, 4.5, [
        "Разработан работающий портал: 68 маршрутов API, 17 таблиц MySQL, 35 страниц",
        "Реализованы каталог, карточка с галереей, избранное, заявки, кабинеты риелтора и администратора",
        "Все проверки пройдены",
        "Практическая значимость — основа сайта небольшого агентства",
    ], size=20, bullet="—", space_after=10)
    box(s, 7.1, 1.7, 5.6, 5.1, fill=INK, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.05)
    text(s, 7.4, 1.9, 5.0, 0.45, "Перспективы развития", size=22, bold=True, color=GOLD)
    text(s, 7.4, 2.5, 5.0, 4.2, [
        "Онлайн-чат с риелтором",
        "Уведомления по email",
        "Ипотечный калькулятор",
        "Рекомендации объектов",
        "Виртуальные туры",
        "Мобильное приложение",
    ], size=20, color=WHITE, bullet="—", space_after=8)

    # ---------------- 15. Спасибо за внимание
    s = blank(prs, INK)
    picture(s, D("logo_dark.png"), 4.67, 1.55, 4.0, None, border=False)
    text(s, 0.6, 3.0, 12.1, 0.9, "Спасибо за внимание!", size=44, color=WHITE, font=HEAD_FONT, bold=True, align=PP_ALIGN.CENTER)
    text(s, 0.6, 3.95, 12.1, 0.6, "Готов ответить на ваши вопросы", size=24, color=GOLD, align=PP_ALIGN.CENTER)
    picture(s, S("01_home.png"), 4.67, 4.75, 4.0, None)

    prs.core_properties.title = "EstateHub — веб-портал агентства недвижимости"
    prs.core_properties.author = ""
    prs.core_properties.last_modified_by = ""
    prs.save(OUT)
    print("slides:", len(prs.slides))


if __name__ == "__main__":
    build()
    subprocess.run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", CW, OUT], check=True, capture_output=True)
    print("pdf ok")
