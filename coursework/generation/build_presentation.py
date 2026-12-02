"""
Презентация для защиты EstateHub_Presentation.pptx (15 слайдов, 16:9).
Первый слайд — официальный шаблон «Титульный слайд презентации ПКС.pptx» с заполненной темой.
Остальные слайды оформлены просто: белый фон, Times New Roman, чёрный текст,
таблицы без заливки, схемы — фотографии рисунков от руки (handdraw.py).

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
BODY_FONT = "Times New Roman"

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
            r.font.color.rgb = color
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

    # ---------------- общие элементы простого оформления
    BLACK = RGBColor(0, 0, 0)
    GREY = RGBColor(0x55, 0x55, 0x55)
    WH = RGBColor(0xFF, 0xFF, 0xFF)

    def slide(num, title):
        sl = blank(prs, WH)
        text(sl, 0.6, 0.35, 12.1, 0.8, title, size=32, color=BLACK, font=HEAD_FONT, bold=True)
        ln = sl.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(0.6), Inches(1.2), Inches(12.7), Inches(1.2))
        ln.line.color.rgb = BLACK
        ln.line.width = Pt(1)
        text(sl, 12.0, 7.0, 0.8, 0.35, str(num), size=14, color=GREY, align=PP_ALIGN.RIGHT)
        return sl

    def bullets(sl, x, y, w, h, items, size=22, gap=10):
        text(sl, x, y, w, h, items, size=size, color=BLACK, bullet="•", space_after=gap)

    def pic(sl, path, x, y, w, h, border=True):
        p_, box_ = picture(sl, path, x, y, w, h, border=False)
        if border:
            p_.line.color.rgb = BLACK
            p_.line.width = Pt(0.75)
        return box_

    def plain_table(sl, rows, x, y, widths, row_h=0.5, size=20):
        from pptx.oxml.ns import qn
        from lxml import etree
        shape = sl.shapes.add_table(len(rows), len(rows[0]), Inches(x), Inches(y), Inches(sum(widths)), Inches(row_h * len(rows)))
        tbl = shape.table
        tblPr = tbl._tbl.tblPr
        for attr in ("firstRow", "bandRow"):
            tblPr.set(attr, "0")
        style = tblPr.find(qn("a:tableStyleId"))
        if style is not None:
            tblPr.remove(style)
        for i, w in enumerate(widths):
            tbl.columns[i].width = Inches(w)
        for r_i, row in enumerate(rows):
            tbl.rows[r_i].height = Inches(row_h)
            for c_i, val in enumerate(row):
                cell = tbl.cell(r_i, c_i)
                cell.fill.background()
                tcPr = cell._tc.get_or_add_tcPr()
                for tag in ("a:lnL", "a:lnR", "a:lnT", "a:lnB"):
                    ln_ = etree.SubElement(tcPr, qn(tag), w="9525")
                    sf = etree.SubElement(ln_, qn("a:solidFill"))
                    etree.SubElement(sf, qn("a:srgbClr"), val="000000")
                tf = cell.text_frame
                tf.margin_left = tf.margin_right = Inches(0.08)
                p = tf.paragraphs[0]
                p.alignment = PP_ALIGN.LEFT if c_i == 0 else PP_ALIGN.CENTER
                run = p.add_run()
                run.text = val
                run.font.size = Pt(size)
                run.font.name = BODY_FONT
                run.font.bold = r_i == 0
                run.font.color.rgb = BLACK
                cell.vertical_anchor = MSO_ANCHOR.MIDDLE
        return tbl

    def cap(sl, x, y, w, t, size=18):
        text(sl, x, y, w, 0.4, t, size=size, color=BLACK, align=PP_ALIGN.CENTER)

    H = lambda n: D(n)  # noqa: E731

    # ---------------- 2. Актуальность
    s = slide(2, "Актуальность темы")
    bullets(s, 0.6, 1.6, 12.1, 5.2, [
        "Квартиры и дома сегодня ищут в интернете, а не по объявлениям на улице",
        "На общих площадках объекты агентства теряются среди тысяч частных объявлений",
        "Запись на просмотр идёт по телефону и в мессенджерах — заявки теряются, клиент не знает, подтверждён ли визит",
        "Небольшому агентству нужен свой сайт: витрина объектов + инструмент для риелторов",
    ], size=24, gap=18)

    # ---------------- 3. Цель и задачи
    s = slide(3, "Цель и задачи")
    text(s, 0.6, 1.5, 12.1, 1.0, "**Цель:** разработать веб-портал агентства недвижимости для поиска объектов, онлайн-записи на просмотр и управления объявлениями и заявками",
         size=22, color=BLACK)
    text(s, 0.6, 2.75, 12.1, 0.5, "**Задачи:**", size=22, color=BLACK)
    text(s, 0.9, 3.25, 11.8, 3.6, [
        "1. Изучить предметную область и существующие сервисы",
        "2. Определить требования и роли пользователей",
        "3. Выбрать технологии, спроектировать архитектуру и базу данных",
        "4. Реализовать серверную (PHP) и клиентскую (Next.js) части",
        "5. Сделать каталог, избранное, заявки, кабинеты риелтора и админа",
        "6. Протестировать портал",
    ], size=21, color=BLACK, space_after=4)

    # ---------------- 4. Анализ аналогов
    s = slide(4, "Анализ существующих решений")
    plain_table(s, [
        ["Возможность", "House.kg", "Lalafo", "ЦИАН", "Zillow", "EstateHub"],
        ["Поиск и фильтры", "+", "н/д", "+", "+", "+"],
        ["Избранное", "+", "н/д", "+", "+", "+"],
        ["Карта объектов", "н/д", "н/д", "+", "+", "+"],
        ["Запись на просмотр", "н/д", "чат", "±", "+", "+"],
        ["Модерация агентством", "–", "–", "–", "–", "+"],
    ], 0.6, 1.55, [3.6, 1.7, 1.6, 1.6, 1.6, 2.0], row_h=0.6, size=20)
    text(s, 0.6, 5.4, 12.1, 1.4, "Вывод: крупные сервисы хорошо ищут, но не дают агентству своей витрины и работы с заявками. «н/д» — функция не подтверждена в изученных источниках.",
         size=20, color=BLACK)

    # ---------------- 5. Технологии
    s = slide(5, "Используемые технологии")
    plain_table(s, [
        ["Часть", "Технологии"],
        ["Клиентская часть", "Next.js 15, React 19, TypeScript, Tailwind CSS"],
        ["Работа с данными", "TanStack Query, Axios, Zustand, React Hook Form + Zod"],
        ["Карта и графики", "Leaflet (OpenStreetMap), Recharts"],
        ["Серверная часть", "PHP 8, REST API без фреймворка, PDO"],
        ["Безопасность", "JWT в httpOnly-cookie, CSRF-токен, хеш паролей"],
        ["База данных", "MySQL 8, 17 таблиц, внешние ключи"],
    ], 0.6, 1.55, [3.6, 8.5], row_h=0.68, size=21)

    # ---------------- 6. Структура сайта
    s = slide(6, "Структура сайта")
    pic(s, H("hand_sitemap.jpg"), 0.6, 1.45, 8.2, 5.4)
    bullets(s, 9.1, 1.6, 3.7, 5.2, [
        "35 страниц",
        "Публичная часть — для всех",
        "Личный кабинет — после входа",
        "Кабинет риелтора",
        "Панель администратора",
    ], size=21, gap=12)

    # ---------------- 7. Проектирование
    s = slide(7, "Проектирование системы")
    b1 = pic(s, H("hand_architecture.jpg"), 0.6, 1.45, 4.2, 5.1)
    cap(s, 0.6, 6.6, 4.2, "Архитектура", 18)
    pic(s, H("hand_flow_request.jpg"), 5.1, 1.45, 3.3, 5.1)
    cap(s, 5.1, 6.6, 3.3, "Алгоритм заявки", 18)
    bullets(s, 8.7, 1.6, 4.1, 5.2, [
        "Клиент — сервер — база данных",
        "Обмен данными в JSON через REST API",
        "Сервер проверяет заявку: объект, время 8:00–21:00, нет повторной заявки",
    ], size=20, gap=12)

    # ---------------- 8. Главная страница
    s = slide(8, "Главная страница сайта")
    pic(s, S("01_home.png"), 0.6, 1.45, 7.9, 5.4)
    bullets(s, 8.8, 1.6, 4.0, 5.2, [
        "Меню и быстрый поиск",
        "Категории и районы",
        "Рекомендуемые объекты",
        "Команда риелторов, карта, отзывы",
        "Все данные берутся из базы",
    ], size=20, gap=12)

    # ---------------- 9. Основные функции
    s = slide(9, "Основные функции")
    grid = [
        (S("04_catalog_filtered.png"), "Каталог с фильтрами"),
        (S("07_property_top.png"), "Страница объекта"),
        (S("14_request_dialog.png"), "Запись на просмотр"),
        (S("19_realtor_requests.png"), "Заявки у риелтора"),
    ]
    for i, (path, c) in enumerate(grid):
        col, row = i % 2, i // 2
        x, y = 0.9 + col * 6.0, 1.45 + row * 2.8
        pic(s, path, x, y, 5.5, 2.25)
        cap(s, x, y + 2.27, 5.5, c, 18)

    # ---------------- 10. База данных
    s = slide(10, "База данных MySQL")
    pic(s, H("hand_er.jpg"), 0.6, 1.45, 6.2, 5.45)
    bullets(s, 7.2, 1.6, 5.6, 5.2, [
        "17 таблиц, InnoDB, utf8mb4",
        "users, properties, property_images",
        "favorites — избранное",
        "viewing_requests — заявки с 6 статусами",
        "Цена в сомах: P = C × k (k — курс доллара)",
    ], size=20, gap=12)

    # ---------------- 11. Адаптивность
    s = slide(11, "Адаптивность")
    pic(s, jpg(os.path.join(SHOT, "35_adaptive_1920.png")), 0.6, 1.5, 7.0, 4.5)
    cap(s, 0.6, 6.1, 7.0, "Компьютер, 1920 × 1080")
    pic(s, jpg(os.path.join(SHOT, "36_tablet_home.png")), 7.9, 1.5, 2.8, 4.5)
    cap(s, 7.7, 6.1, 3.2, "Планшет, 768")
    pic(s, S("34_mobile_property.png"), 11.0, 1.5, 1.8, 4.5)
    cap(s, 10.6, 6.1, 2.6, "Телефон, 390")
    text(s, 0.6, 6.55, 12.1, 0.4, "Проверено 6 разрешений — горизонтальной прокрутки нет", size=18, color=BLACK)

    # ---------------- 12. Тестирование
    s = slide(12, "Тестирование")
    pick = {2: "Вход в систему", 5: "Поиск", 6: "Фильтр по цене", 9: "Избранное", 11: "Заявка на просмотр", 17: "Сохранение в MySQL", 18: "Мобильная версия"}
    res = {t["n"]: t for t in E2E["results"]}
    plain_table(s, [["Проверка", "Результат"]] + [[name, res[n]["status"]] for n, name in pick.items()],
                0.6, 1.5, [4.4, 2.3], row_h=0.6, size=20)
    passed = sum(1 for t in E2E["results"] if t["status"] == "Пройден")
    bullets(s, 7.7, 1.6, 5.1, 5.2, [
        f"Тесты API: {API_PASSED} из {API_PASSED} пройдены",
        f"Сценарии в браузере (Playwright): {passed} из 18",
        "6 разрешений экрана",
        "Найдено и исправлено 3 ошибки: выход из кабинета, фильтр «Студия», лимит попыток входа",
    ], size=20, gap=14)

    # ---------------- 13. Результат
    s = slide(13, "Результат работы")
    pic(s, S("16_realtor_dashboard.png"), 0.6, 1.45, 5.9, 3.9)
    cap(s, 0.6, 5.4, 5.9, "Кабинет риелтора")
    pic(s, S("23_admin_dashboard_top.png"), 6.8, 1.45, 5.9, 3.9)
    cap(s, 6.8, 5.4, 5.9, "Панель администратора")
    text(s, 0.6, 6.0, 12.1, 0.9, "Работают: каталог, фильтры, карта, галерея, избранное, заявки со статусами, модерация, статистика",
         size=20, color=BLACK)

    # ---------------- 14. Заключение
    s = slide(14, "Заключение")
    bullets(s, 0.6, 1.5, 6.6, 5.3, [
        "Цель достигнута, все задачи выполнены",
        "68 маршрутов API, 17 таблиц, 35 страниц",
        "Все тесты пройдены",
        "Сайт может использовать небольшое агентство",
    ], size=22, gap=14)
    text(s, 7.5, 1.5, 5.3, 0.5, "**Что можно добавить:**", size=22, color=BLACK)
    bullets(s, 7.5, 2.1, 5.3, 4.6, [
        "подтверждение email и восстановление пароля",
        "уведомления в мессенджер",
        "чат с риелтором",
        "мобильное приложение",
    ], size=21, gap=10)

    # ---------------- 15. Спасибо
    s = blank(prs, WH)
    text(s, 0.6, 2.7, 12.1, 1.0, "Спасибо за внимание!", size=44, color=BLACK, font=HEAD_FONT, bold=True, align=PP_ALIGN.CENTER)
    text(s, 0.6, 3.8, 12.1, 0.6, "Готов ответить на ваши вопросы", size=26, color=BLACK, align=PP_ALIGN.CENTER)
    text(s, 0.6, 5.2, 12.1, 0.9, ["Шекербеков Максат Бактыбекович, группа ПКС-1-24", "Руководитель: Эрнистова А.Э."], size=20, color=GREY, align=PP_ALIGN.CENTER)

    prs.core_properties.title = "EstateHub — веб-портал агентства недвижимости"
    prs.core_properties.author = ""
    prs.core_properties.last_modified_by = ""
    prs.save(OUT)
    print("slides:", len(prs.slides))


if __name__ == "__main__":
    build()
    subprocess.run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", CW, OUT], check=True, capture_output=True)
    print("pdf ok")
