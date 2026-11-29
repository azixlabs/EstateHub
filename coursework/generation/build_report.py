"""
Сборка отчёта EstateHub_Kursovaya.docx на основе официального шаблона титульного листа.

  python3 coursework/generation/build_report.py

1) копируется шаблон «Титулка КП ПКС(3).docx» (сохраняются поля, шрифты, расположение),
   в него вписывается тема;
2) после титульного листа начинается второй раздел документа (поля 3 / 1,5 / 2 / 2 см,
   номер страницы в нижнем колонтитуле; титульный лист учитывается в нумерации, но номер на нём не выводится);
3) формируются содержание (поле TOC) и все разделы;
4) документ конвертируется в PDF LibreOffice, по PDF определяются номера страниц заголовков,
   оглавление заполняется ими, после чего документ и PDF собираются повторно.
"""
import copy
import os
import re
import shutil
import subprocess
import sys

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml.ns import qn
from docx.shared import Cm, Pt

sys.path.insert(0, os.path.dirname(__file__))
import docx_kit as K  # noqa: E402
import report_content as RC  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
CW = os.path.dirname(HERE)
TEMPLATE = os.path.join(HERE, "templates", "title_template.docx")
OUT_DOCX = os.path.join(CW, "EstateHub_Kursovaya.docx")
OUT_PDF = os.path.join(CW, "EstateHub_Kursovaya.pdf")

TOPIC = "«Веб-портал агентства недвижимости»"


def prepare_title(doc):
    """Вписывает тему в шаблон и отделяет титульный лист отдельным разделом."""
    for p in doc.paragraphs:
        if p.text.startswith("Тема:"):
            runs = p.runs
            for r in runs[1:]:
                r._r.getparent().remove(r._r)
            r = p.add_run(TOPIC)
            r.font.bold = True
            r.font.size = Pt(14)
            r.font.name = "Times New Roman"
            break
    body = doc.element.body
    sect = body.find(qn("w:sectPr"))
    last_par = [p for p in doc.paragraphs][-1]
    ppr = last_par._p.get_or_add_pPr()
    ppr.append(copy.deepcopy(sect))  # раздел 1 (титульный лист) — как в шаблоне
    # раздел 2 — основной текст
    sec = doc.sections[-1]
    sec.top_margin = Cm(2)
    sec.bottom_margin = Cm(2)
    sec.left_margin = Cm(3)
    sec.right_margin = Cm(1.5)
    sec.footer_distance = Cm(1.0)
    # номер страницы берётся из колонтитула шаблона (поле PAGE по центру);
    # на титульном листе он скрыт параметром «особый колонтитул первой страницы»
    sec.different_first_page_header_footer = False


def toc_text(block_text):
    return block_text.replace("\n", ". ") if block_text.startswith("ПРИЛОЖЕНИЕ") else block_text


def collect_toc():
    items = []
    for b in RC.CONTENT:
        if b[0] == "h1":
            t = b[1]
            if t.startswith("ПРИЛОЖЕНИЕ"):
                head, tail = t.split("\n", 1)
                items.append((1, f"Приложение {head.split()[1]} — {tail}"))
            elif t[0].isdigit():
                items.append((1, t))
            else:
                items.append((1, t))
        elif b[0] == "h2":
            items.append((2, b[1]))
    return items


def numbering():
    """Сквозная нумерация рисунков, таблиц и листингов в порядке появления."""
    nums = {"fig": {}, "tab": {}, "lst": {}}
    counters = {"fig": 0, "tab": 0, "lst": 0}
    kinds = {"fig": "fig", "row": "fig", "tab": "tab", "code": "lst"}
    for b in RC.CONTENT:
        if b[0] in kinds:
            k = kinds[b[0]]
            counters[k] += 1
            nums[k][b[1]] = counters[k]
    return nums


def resolve(text, nums):
    def rep(m):
        kind, key = m.group(1), m.group(2)
        if key not in nums[kind]:
            raise KeyError(f"Нет объекта {kind}:{key}")
        return str(nums[kind][key])

    return re.sub(r"\[\[(fig|tab|lst):([a-z0-9_]+)\]\]", rep, text)


def build(page_numbers=None):
    doc = Document(TEMPLATE)
    prepare_title(doc)
    K.setup_styles(doc)
    nums = numbering()

    # ---------------- СОДЕРЖАНИЕ
    p = doc.add_paragraph(style="EH Body")
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.space_after = Pt(12)
    K._set_run_font(p.add_run("СОДЕРЖАНИЕ"), K.FONT, 14, bold=True)
    entries = collect_toc()
    pages = page_numbers or {}
    K.toc(doc, [(lvl, txt, pages.get(txt, "00")) for lvl, txt in entries])

    fig_cap = lambda n, t: f"Рисунок {n} — {t}"  # noqa: E731

    for b in RC.CONTENT:
        kind = b[0]
        if kind == "h1":
            text = b[1]
            p = doc.add_paragraph(style="Heading 1")
            p.paragraph_format.page_break_before = True
            lines = text.split("\n")
            for i, ln in enumerate(lines):
                r = p.add_run(ln)
                K._set_run_font(r, K.FONT, 14, bold=True)
                if i < len(lines) - 1:
                    r.add_break(WD_BREAK.LINE)
        elif kind == "h2":
            K.heading(doc, b[1], level=2)
        elif kind == "p":
            K.body(doc, resolve(b[1], nums))
        elif kind == "ul":
            K.bullet(doc, [resolve(x, nums) for x in b[1]])
        elif kind == "ol":
            K.bullet(doc, [resolve(x, nums) for x in b[1]], numbered=True)
        elif kind == "fig":
            _, key, path, width, cap = b
            K.picture(doc, path, width)
            K.caption(doc, fig_cap(nums["fig"][key], cap))
        elif kind == "row":
            _, key, items, width, cap = b
            K.image_row(doc, items, width, fig_cap(nums["fig"][key], cap))
        elif kind == "tab":
            _, key, cap, headers, rows, widths, size = b
            K.caption(doc, f"Таблица {nums['tab'][key]} — {cap}", style="EH Table Caption")
            K.table(doc, headers, rows, widths, size=size)
        elif kind == "code":
            _, key, cap, code = b
            K.caption(doc, f"Листинг {nums['lst'][key]} — {cap}", style="EH Table Caption")
            K.code_block(doc, code, size=9)
        elif kind == "sources":
            for i, (_, text) in enumerate(RC.SOURCES, 1):
                p = doc.add_paragraph(style="EH Body")
                K.add_rich(p, f"{i}. {text}")
        elif kind == "appcode":
            _, num, cap, code, size = b
            K.caption(doc, f"Листинг {num} — {cap}", style="EH Table Caption")
            K.code_block(doc, code, size=size)
        elif kind == "appfig":
            _, num, path, width, cap = b
            K.picture(doc, path, width)
            K.caption(doc, f"Рисунок {num} — {cap}")
        elif kind == "landfig":
            _, num, path, width, cap = b
            from docx.enum.section import WD_SECTION, WD_ORIENT
            sec = doc.add_section(WD_SECTION.NEW_PAGE)
            sec.orientation = WD_ORIENT.LANDSCAPE
            sec.page_width, sec.page_height = Cm(29.7), Cm(21.0)
            sec.left_margin, sec.right_margin, sec.top_margin, sec.bottom_margin = Cm(2), Cm(2), Cm(1.5), Cm(1.5)
            K.picture(doc, path, width)
            # ограничение по высоте листа
            pic = doc.paragraphs[-1].runs[-1]._r.xpath(".//wp:extent")[0]
            cx, cy = int(pic.get("cx")), int(pic.get("cy"))
            maxh = Cm(16.3)
            if cy > maxh:
                k = maxh / cy
                for el in doc.paragraphs[-1].runs[-1]._r.xpath(".//wp:extent | .//a:ext"):
                    el.set("cx", str(int(cx * k)))
                    el.set("cy", str(int(cy * k)))
            K.caption(doc, f"Рисунок {num} — {cap}")
            sec2 = doc.add_section(WD_SECTION.NEW_PAGE)
            sec2.orientation = WD_ORIENT.PORTRAIT
            sec2.page_width, sec2.page_height = Cm(21.0), Cm(29.7)
            sec2.left_margin, sec2.right_margin, sec2.top_margin, sec2.bottom_margin = Cm(3), Cm(1.5), Cm(2), Cm(2)
        elif kind == "approw":
            _, num, items, widths, cap = b
            K.image_row(doc, [(p_, s_) for p_, s_ in items], max(widths), f"Рисунок {num} — {cap}")
        else:
            raise ValueError(kind)

    doc.core_properties.title = "Веб-портал агентства недвижимости EstateHub"
    doc.core_properties.subject = "Курсовой проект"
    doc.core_properties.author = ""
    doc.core_properties.last_modified_by = ""
    doc.save(OUT_DOCX)
    return entries


def to_pdf():
    subprocess.run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", CW, OUT_DOCX], check=True, capture_output=True)


def norm(s):
    return re.sub(r"\s+", " ", s).strip().lower()


def page_map(entries):
    """Номер страницы каждого заголовка по тексту PDF (страницы после содержания)."""
    out = subprocess.run(["pdftotext", "-layout", OUT_PDF, "-"], capture_output=True, text=True).stdout
    pages = out.split("\f")
    texts = [norm(p) for p in pages]
    result = {}
    start = 2  # 0 — титульный лист, далее содержание
    # пропускаем страницы содержания: первая страница, где встречается «введение» как заголовок
    for i in range(1, len(texts)):
        if texts[i].startswith("введение"):
            start = i
            break
    cursor = start
    for lvl, txt in entries:
        key = norm(txt.split(" — ")[0] if txt.startswith("Приложение") else txt)
        key = key[:60]
        for i in range(cursor, len(texts)):
            if key in texts[i]:
                result[txt] = i + 1
                cursor = i
                break
        else:
            result[txt] = "?"
    return result, len(pages) - (1 if pages and not pages[-1].strip() else 0)


if __name__ == "__main__":
    entries = build()
    to_pdf()
    pm, total = page_map(entries)
    entries = build(pm)
    to_pdf()
    pm2, total = page_map(entries)
    if pm2 != pm:
        print("Номера страниц изменились после заполнения оглавления — повторная сборка")
        build(pm2)
        to_pdf()
        pm3, total = page_map(entries)
        print("стабильно:", pm3 == pm2)
        pm2 = pm3
    for k, v in pm2.items():
        print(f"{v:>4}  {k}")
    print("Всего страниц:", total)
