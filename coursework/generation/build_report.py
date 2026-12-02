"""
Сборка отчёта EstateHub_Kursovaya.docx (версия 2, уточнённые требования колледжа).

  python3 coursework/generation/build_report.py

Оформление: A4; поля: левое 30 мм, правое 15 мм, верхнее 15 мм, нижнее 20 мм; Times New Roman 12 пт,
интервал 1,5, выравнивание по ширине, абзацный отступ 1,25 см. Верхний колонтитул — номер страницы
по центру, нижний — фамилия, инициалы и группа (расстояние от края 10 мм). Нумерация сквозная
с титульного листа, на титульном листе номер не печатается.

Порядок: титульный лист (официальный шаблон) → аннотация → содержание → введение → главы 1–3
с выводами → заключение → список источников (в порядке упоминания) → приложения 1–5.
Номера страниц в содержании рассчитываются по PDF, полученному в LibreOffice.
"""
import copy
import os
import re
import subprocess
import sys

from docx import Document
from docx.enum.section import WD_ORIENT, WD_SECTION
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_TAB_ALIGNMENT
from docx.oxml.ns import qn
from docx.shared import Cm, Pt

sys.path.insert(0, os.path.dirname(__file__))
import docx_kit as K  # noqa: E402
import report_content_v3 as RC  # noqa: E402

K.BASE = 12
HERE = os.path.dirname(os.path.abspath(__file__))
CW = os.path.dirname(HERE)
TEMPLATE = os.path.join(HERE, "templates", "title_template_v3.docx")
OUT_DOCX = os.path.join(CW, "EstateHub_Kursovaya.docx")
OUT_PDF = os.path.join(CW, "EstateHub_Kursovaya.pdf")

TOPIC = "«Веб-портал агентства недвижимости»"
FOOTER_TEXT = f"{RC.STUDENT}, {RC.GROUP}"
LINE = Pt(18)  # одна пустая строка при 12 пт и интервале 1,5


# ------------------------------------------------------------------ титульный лист
def set_par_text(p, text):
    runs = p.runs
    runs[0].text = text
    for r in runs[1:]:
        r._r.getparent().remove(r._r)


def prepare_title(doc):
    surname_done = False
    for p in doc.paragraphs:
        t = p.text
        if t.startswith("Тема:"):
            for r in p.runs[1:]:
                r._r.getparent().remove(r._r)
            r = p.add_run(TOPIC)
            r.font.bold = True
            r.font.size = Pt(14)
            r.font.name = "Times New Roman"
        elif "ПКС-_-__" in t:
            set_par_text(p, t.replace("ПКС-_-__", RC.GROUP).rstrip())
        elif t.strip() == "Руководитель:":
            set_par_text(p, "Проверила:")
        elif t.strip() == "Фамилия и инициалы.":
            set_par_text(p, RC.SUPERVISOR if surname_done else RC.STUDENT)
            surname_done = True
    body = doc.element.body
    sect = body.find(qn("w:sectPr"))
    last_par = doc.paragraphs[-1]
    last_par._p.get_or_add_pPr().append(copy.deepcopy(sect))  # раздел 1 — титульный лист как в шаблоне

    sec = doc.sections[-1]  # раздел 2 — аннотация, содержание, введение (без колонтитулов)
    setup_body_section(sec)
    empty_header_footer(sec)


def setup_body_section(sec, landscape=False):
    if landscape:
        sec.orientation = WD_ORIENT.LANDSCAPE
        sec.page_width, sec.page_height = Cm(29.7), Cm(21.0)
        sec.left_margin, sec.right_margin = Cm(2.0), Cm(1.5)
        sec.top_margin, sec.bottom_margin = Cm(1.5), Cm(2.0)
    else:
        sec.orientation = WD_ORIENT.PORTRAIT
        sec.page_width, sec.page_height = Cm(21.0), Cm(29.7)
        sec.left_margin, sec.right_margin = Cm(3.0), Cm(1.5)
        sec.top_margin, sec.bottom_margin = Cm(1.5), Cm(2.0)
    sec.header_distance = Cm(1.0)
    sec.footer_distance = Cm(1.0)
    sec.different_first_page_header_footer = False


def _fresh(hf):
    """Отдельный (не связанный с предыдущим разделом) пустой колонтитул."""
    hf.is_linked_to_previous = True
    hf.is_linked_to_previous = False


def empty_header_footer(sec):
    for hf in (sec.header, sec.footer):
        _fresh(hf)
        for p in hf.paragraphs:
            for r in list(p.runs):
                r._r.getparent().remove(r._r)


def make_header_footer(sec):
    _fresh(sec.header)
    _fresh(sec.footer)
    hdr = sec.header
    hdr.is_linked_to_previous = False
    hp = hdr.paragraphs[0]
    for r in list(hp.runs):
        r._r.getparent().remove(r._r)
    hp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    hp.paragraph_format.first_line_indent = Cm(0)
    K.add_field(hp, "PAGE", "2")
    ftr = sec.footer
    ftr.is_linked_to_previous = False
    fp = ftr.paragraphs[0]
    for r in list(fp.runs):
        r._r.getparent().remove(r._r)
    fp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    fp.paragraph_format.first_line_indent = Cm(0)
    K._set_run_font(fp.add_run(FOOTER_TEXT), K.FONT, 10)


# ------------------------------------------------------------------ стили
def setup_styles(doc):
    K.setup_styles(doc)
    st = doc.styles
    body = st["EH Body"]
    body.font.size = Pt(12)
    h1 = st["Heading 1"]
    h1.font.size = Pt(14)
    h1.paragraph_format.space_after = LINE
    h1.paragraph_format.space_before = Pt(0)
    h2 = st["Heading 2"]
    h2.font.size = Pt(12)
    h2.paragraph_format.first_line_indent = Cm(1.25)
    h2.paragraph_format.space_before = Pt(6)
    h2.paragraph_format.space_after = LINE
    h2.paragraph_format.line_spacing = 1.5
    for name in ("EH Caption", "EH Table Caption"):
        st[name].font.size = Pt(12)
    st["EH TOC"].font.size = Pt(12)
    st["EH TOC2"].font.size = Pt(12)
    st["EH TOC"].paragraph_format.line_spacing = 1.5
    st["EH TOC2"].paragraph_format.line_spacing = 1.5
    st["EH Cell"].font.size = Pt(10)


# ------------------------------------------------------------------ нумерация
FIG_KINDS = ("fig", "row", "landfig")


def numbering():
    nums = {"fig": {}, "tab": {}, "lst": {}}
    c = {"fig": 0, "tab": 0, "lst": 0}
    for b in RC.CONTENT:
        k = "fig" if b[0] in FIG_KINDS else "tab" if b[0] == "tab" else "lst" if b[0] == "code" else None
        if k:
            c[k] += 1
            nums[k][b[1]] = c[k]
    return nums


def resolve(text, nums):
    def rep(m):
        kind, key = m.group(1), m.group(2)
        return str(nums[kind][key])

    return re.sub(r"\[\[(fig|tab|lst):([a-z0-9_]+)\]\]", rep, text)


def text_blocks():
    for b in RC.CONTENT:
        if b[0] in ("p", "pwhere"):
            yield b[1]
        elif b[0] in ("ul", "ol"):
            yield from b[1]


BRACKET = re.compile(r"\[(\d+(?:,\s*\d+)*)\]")


def source_order():
    """Источники нумеруются в порядке первого упоминания в тексте."""
    order = []
    for t in text_blocks():
        for g in BRACKET.findall(t):
            for n in g.split(","):
                n = int(n)
                if n not in order:
                    order.append(n)
    for n in range(1, len(RC.SOURCES) + 1):
        if n not in order:
            order.append(n)
    return {old: new for new, old in enumerate(order, 1)}, order


SRC_MAP, SRC_ORDER = source_order()


def renum_sources(text):
    return BRACKET.sub(lambda m: "[" + ", ".join(str(SRC_MAP[int(x)]) for x in sorted(m.group(1).split(","), key=lambda v: SRC_MAP[int(v)])) + "]", text)


def prep(text, nums):
    return renum_sources(resolve(text, nums))


# ------------------------------------------------------------------ блоки
def body(doc, text):
    p = doc.add_paragraph(style="EH Body")
    K.add_rich(p, text, size=12)
    return p


def heading1(doc, text, break_before=True):
    p = doc.add_paragraph(style="Heading 1")
    p.paragraph_format.page_break_before = break_before
    K._set_run_font(p.add_run(text), K.FONT, 14, bold=True)
    return p


def caption_fig(doc, n, text):
    p = doc.add_paragraph(style="EH Caption")
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = LINE
    K.add_rich(p, f"Рис. {n}. {text}", size=12)


def picture(doc, path, width):
    p = K.picture(doc, path, width)
    p.paragraph_format.space_before = LINE
    return p


def table_caption(doc, n, title, break_before=False):
    p = doc.add_paragraph(style="EH Table Caption")
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.page_break_before = break_before
    K.add_rich(p, f"Таблица {n}", size=12)
    p2 = doc.add_paragraph(style="EH Table Caption")
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p2.paragraph_format.space_after = Pt(6)
    K.add_rich(p2, f"**{title}**", size=12)


def keep_table_together(t):
    rows = t.rows
    for row in rows[:-1]:
        for c in row.cells:
            for p in c.paragraphs:
                p.paragraph_format.keep_with_next = True


def formula(doc, expr, num):
    p = doc.add_paragraph(style="EH Body")
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(6)
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    ts = p.paragraph_format.tab_stops
    ts.add_tab_stop(Cm(8.25), WD_TAB_ALIGNMENT.CENTER)
    ts.add_tab_stop(Cm(16.5), WD_TAB_ALIGNMENT.RIGHT)
    K._set_run_font(p.add_run("\t"), K.FONT, 12)
    r = p.add_run(expr)
    K._set_run_font(r, K.FONT, 13, italic=True)
    K._set_run_font(p.add_run(f"\t({num})"), K.FONT, 12)


def collect_toc():
    items = []
    for b in RC.CONTENT:
        if b[0] == "h1":
            items.append((1, b[1]))
        elif b[0] == "h2":
            items.append((2, b[1]))
        elif b[0] == "app":
            items.append((1, f"Приложение {b[1]}. {b[2]}"))
    return items


def build(page_numbers=None, stats=None):
    doc = Document(TEMPLATE)
    prepare_title(doc)
    setup_styles(doc)
    nums = numbering()
    stats = stats or {"pages": "00"}
    first_pre = True

    for b in RC.CONTENT:
        kind = b[0]
        if kind == "pre_h1":
            p = doc.add_paragraph(style="EH Body")
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.first_line_indent = Cm(0)
            p.paragraph_format.space_after = LINE
            p.paragraph_format.page_break_before = not first_pre
            first_pre = False
            K._set_run_font(p.add_run(b[1]), K.FONT, 14, bold=True)
        elif kind == "toc":
            p = doc.add_paragraph(style="EH Body")
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.first_line_indent = Cm(0)
            p.paragraph_format.space_after = LINE
            p.paragraph_format.page_break_before = True
            K._set_run_font(p.add_run("СОДЕРЖАНИЕ"), K.FONT, 14, bold=True)
            pages = page_numbers or {}
            K.toc(doc, [(lvl, t, pages.get(t, "00")) for lvl, t in collect_toc()])
        elif kind == "h1" and b[1].startswith("ГЛАВА 1"):
            # с первой главы начинается раздел с колонтитулами
            sec = doc.add_section(WD_SECTION.NEW_PAGE)
            setup_body_section(sec)
            make_header_footer(sec)
            heading1(doc, b[1], break_before=False)
        elif kind == "h1":
            heading1(doc, b[1])
        elif kind == "h2":
            p = doc.add_paragraph(style="Heading 2")
            K._set_run_font(p.add_run(b[1]), K.FONT, 12, bold=True)
        elif kind == "h3":
            p = doc.add_paragraph(style="EH Body")
            p.paragraph_format.keep_with_next = True
            p.paragraph_format.space_before = Pt(6)
            K._set_run_font(p.add_run(b[1]), K.FONT, 12, bold=True)
        elif kind == "p":
            text = b[1].format(**stats) if "{pages}" in b[1] else b[1]
            body(doc, prep(text, nums))
        elif kind == "pwhere":
            p = body(doc, prep(b[1], nums))
            p.paragraph_format.first_line_indent = Cm(0)
        elif kind in ("ul", "ol"):
            for i, it in enumerate(b[1], 1):
                body(doc, (f"{i}) " if kind == "ol" else "– ") + prep(it, nums))
        elif kind == "formula":
            formula(doc, b[1], b[2])
        elif kind == "fig":
            _, key, path, width, cap = b
            picture(doc, path, width)
            caption_fig(doc, nums["fig"][key], cap)
        elif kind == "row":
            _, key, items, width, cap = b
            t = K.image_row(doc, items, width, f"Рис. {nums['fig'][key]}. {cap}")
            sp = doc.add_paragraph(style="EH Caption")
            sp.paragraph_format.space_after = Pt(6)
        elif kind == "landfig":
            _, key, path, width, cap = b
            sec = doc.add_section(WD_SECTION.NEW_PAGE)
            setup_body_section(sec, landscape=True)
            K.picture(doc, path, width)
            r = doc.paragraphs[-1].runs[-1]._r
            ext = r.xpath(".//wp:extent")[0]
            cx, cy = int(ext.get("cx")), int(ext.get("cy"))
            maxh = Cm(15.5)
            if cy > maxh:
                k = maxh / cy
                for el in r.xpath(".//wp:extent | .//a:ext"):
                    el.set("cx", str(int(cx * k)))
                    el.set("cy", str(int(cy * k)))
            caption_fig(doc, nums["fig"][key], cap)
            sec2 = doc.add_section(WD_SECTION.NEW_PAGE)
            setup_body_section(sec2)
        elif kind == "tab":
            _, key, cap, headers, rows, widths, size = b[:7]
            opts = b[7] if len(b) > 7 else {}
            table_caption(doc, nums["tab"][key], cap, opts.get("break_before", False))
            center = tuple(range(1, len(headers))) if opts.get("center") else ()
            t = K.table(doc, headers, [[prep(c, nums) for c in r] for r in rows], widths, size=min(size, 10.5), align_center_cols=center)
            if not opts.get("allow_split"):
                keep_table_together(t)
        elif kind == "tabcont":
            _, key, headers, rows, widths, size = b
            p = doc.add_paragraph(style="EH Table Caption")
            p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            p.paragraph_format.page_break_before = True
            p.paragraph_format.space_after = Pt(6)
            K.add_rich(p, f"Продолжение табл. {nums['tab'][key]}", size=12)
            t = K.table(doc, headers, rows, widths, size=min(size, 10.5))
            keep_table_together(t)
        elif kind == "code":
            _, key, cap, code = b[:4]
            size = b[4] if len(b) > 4 else 9
            p = doc.add_paragraph(style="EH Table Caption")
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_before = Pt(12)
            K.add_rich(p, f"Листинг {nums['lst'][key]}. {cap}", size=12)
            K.code_block(doc, code, size=size)
        elif kind == "sources":
            for new, old in enumerate(SRC_ORDER, 1):
                p = doc.add_paragraph(style="EH Body")
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                K.add_rich(p, f"{new}. {RC.SOURCES[old - 1][1]}", size=12)
        elif kind == "app":
            _, n, title = b
            p = doc.add_paragraph(style="Heading 1")
            p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            p.paragraph_format.page_break_before = True
            p.paragraph_format.space_after = Pt(6)
            K._set_run_font(p.add_run(f"ПРИЛОЖЕНИЕ {n}"), K.FONT, 12, bold=True)
            p2 = doc.add_paragraph(style="EH Body")
            p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p2.paragraph_format.first_line_indent = Cm(0)
            p2.paragraph_format.space_after = LINE
            K._set_run_font(p2.add_run(title), K.FONT, 12, bold=True)
        else:
            raise ValueError(kind)

    doc.core_properties.title = "Веб-портал агентства недвижимости EstateHub"
    doc.core_properties.subject = "Курсовой проект"
    doc.core_properties.author = RC.STUDENT_FULL
    doc.core_properties.last_modified_by = RC.STUDENT_FULL
    doc.save(OUT_DOCX)


def to_pdf():
    subprocess.run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", CW, OUT_DOCX], check=True, capture_output=True)


def norm(s):
    return re.sub(r"-\s+", "-", re.sub(r"\s+", " ", s)).strip().lower()


def page_texts():
    out = subprocess.run(["pdftotext", "-layout", OUT_PDF, "-"], capture_output=True, text=True).stdout
    pages = out.split("\f")
    if pages and not pages[-1].strip():
        pages = pages[:-1]
    # убираем номер страницы из верхнего колонтитула
    return [re.sub(r"^\d+\s+", "", norm(p)) for p in pages]


def page_map(entries):
    texts = page_texts()
    start = next(i for i in range(1, len(texts)) if texts[i].startswith("введение"))
    result, cursor = {}, start
    for lvl, txt in entries:
        key = norm(txt)
        if key.startswith("приложение "):
            key = norm(txt.split(".")[0])
        key = key[:60]
        for i in range(cursor, len(texts)):
            if key in texts[i]:
                result[txt] = i + 1
                cursor = i
                break
        else:
            result[txt] = "?"
    return result, len(texts)


def plural(n, forms):
    n = int(n)
    a, b = n % 10, n % 100
    w = forms[0] if a == 1 and b != 11 else forms[1] if 2 <= a <= 4 and not 12 <= b <= 14 else forms[2]
    return f"{n} {w}"


def stats_from(total):
    nums = numbering()
    return {
        "pages": plural(total, ("страницу", "страницы", "страниц")),
        "figs": plural(len(nums["fig"]), ("рисунок", "рисунка", "рисунков")),
        "tabs": plural(len(nums["tab"]), ("таблицу", "таблицы", "таблиц")),
        "lst": plural(len(nums["lst"]), ("листинг", "листинга", "листингов")),
        "srcs": plural(len(RC.SOURCES), ("использованный источник", "использованных источника", "использованных источников")),
    }


if __name__ == "__main__":
    entries = collect_toc()
    build(stats=stats_from(0))
    to_pdf()
    pm, total = page_map(entries)
    for _ in range(3):
        build(pm, stats_from(total))
        to_pdf()
        pm2, total2 = page_map(entries)
        if pm2 == pm and total2 == total:
            break
        pm, total = pm2, total2
    for k, v in pm.items():
        print(f"{v:>4}  {k}")
    print("Всего страниц:", total)
