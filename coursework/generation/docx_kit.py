"""
Вспомогательные функции оформления отчёта в python-docx по требованиям методички:
Times New Roman 14 пт, интервал 1,5, выравнивание по ширине, отступ 1,25 см,
поля 3 / 1,5 / 2 / 2 см, сквозная нумерация, подписи рисунков и таблиц.
"""
import copy
import re

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

FONT = "Times New Roman"
MONO = "Courier New"
BASE = 14  # базовый кегль, переопределяется сборщиком


def _set_run_font(run, name=FONT, size=14, bold=None, italic=None, color=None):
    run.font.name = name
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.insert(0, rfonts)
    for attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rfonts.set(qn(attr), name)
    run.font.size = Pt(size)
    if bold is not None:
        run.font.bold = bold
    if italic is not None:
        run.font.italic = italic
    if color:
        run.font.color.rgb = RGBColor.from_string(color)


def _style_font(style, name=FONT, size=14, bold=False):
    style.font.name = name
    style.font.size = Pt(size)
    style.font.bold = bold
    rpr = style.element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.insert(0, rfonts)
    for attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rfonts.set(qn(attr), name)
    style.font.color.rgb = RGBColor(0, 0, 0)


def _outline(style, level):
    ppr = style.element.get_or_add_pPr()
    el = OxmlElement("w:outlineLvl")
    el.set(qn("w:val"), str(level))
    ppr.append(el)


def setup_styles(doc):
    st = doc.styles

    def get(name, base=None):
        try:
            return st[name]
        except KeyError:
            s = st.add_style(name, WD_STYLE_TYPE.PARAGRAPH)
            if base:
                s.base_style = base
            return s

    body = get("EH Body")
    _style_font(body)
    pf = body.paragraph_format
    pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    pf.first_line_indent = Cm(1.25)
    pf.line_spacing = 1.5
    pf.space_before = Pt(0)
    pf.space_after = Pt(0)
    pf.widow_control = True

    h1 = get("Heading 1")
    _style_font(h1, size=14, bold=True)
    pf = h1.paragraph_format
    pf.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pf.first_line_indent = Cm(0)
    pf.line_spacing = 1.5
    pf.space_before = Pt(0)
    pf.space_after = Pt(12)
    pf.keep_with_next = True
    _outline(h1, 0)

    h2 = get("Heading 2")
    _style_font(h2, size=14, bold=True)
    pf = h2.paragraph_format
    pf.alignment = WD_ALIGN_PARAGRAPH.LEFT
    pf.first_line_indent = Cm(1.25)
    pf.line_spacing = 1.5
    pf.space_before = Pt(6)
    pf.space_after = Pt(3)
    pf.keep_with_next = True
    _outline(h2, 1)

    cap = get("EH Caption")
    _style_font(cap, size=12)
    pf = cap.paragraph_format
    pf.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pf.first_line_indent = Cm(0)
    pf.line_spacing = 1.0
    pf.space_before = Pt(4)
    pf.space_after = Pt(10)

    tcap = get("EH Table Caption")
    _style_font(tcap, size=12)
    pf = tcap.paragraph_format
    pf.alignment = WD_ALIGN_PARAGRAPH.LEFT
    pf.first_line_indent = Cm(0)
    pf.line_spacing = 1.0
    pf.space_before = Pt(8)
    pf.space_after = Pt(4)
    pf.keep_with_next = True

    cell = get("EH Cell")
    _style_font(cell, size=11)
    pf = cell.paragraph_format
    pf.alignment = WD_ALIGN_PARAGRAPH.LEFT
    pf.first_line_indent = Cm(0)
    pf.line_spacing = 1.0
    pf.space_before = Pt(1)
    pf.space_after = Pt(1)

    code = get("EH Code")
    _style_font(code, name=MONO, size=9)
    pf = code.paragraph_format
    pf.alignment = WD_ALIGN_PARAGRAPH.LEFT
    pf.first_line_indent = Cm(0)
    pf.line_spacing = 1.0
    pf.space_before = Pt(0)
    pf.space_after = Pt(0)

    fig = get("EH Figure")
    _style_font(fig)
    pf = fig.paragraph_format
    pf.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pf.first_line_indent = Cm(0)
    pf.line_spacing = 1.0
    pf.space_before = Pt(6)
    pf.space_after = Pt(0)
    pf.keep_with_next = True

    toc = get("EH TOC")
    _style_font(toc)
    pf = toc.paragraph_format
    pf.alignment = WD_ALIGN_PARAGRAPH.LEFT
    pf.first_line_indent = Cm(0)
    pf.line_spacing = 1.0
    pf.space_after = Pt(0)

    toc2 = get("EH TOC2", toc)
    _style_font(toc2)
    toc2.paragraph_format.left_indent = Cm(0.6)
    toc2.paragraph_format.first_line_indent = Cm(0)
    toc2.paragraph_format.line_spacing = 1.0
    toc2.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT


# ------------------------------------------------------------------ inline-разметка: **жирный**, `код`
TOKEN = re.compile(r"(\*\*[^*]+\*\*|`[^`]+`)")


def add_rich(par, text, size=None, font=FONT):
    size = size or BASE
    for part in TOKEN.split(text):
        if not part:
            continue
        if part.startswith("**"):
            _set_run_font(par.add_run(part[2:-2]), font, size, bold=True)
        elif part.startswith("`"):
            _set_run_font(par.add_run(part[1:-1]), MONO, size - 2)
        else:
            _set_run_font(par.add_run(part), font, size)


def body(doc, text):
    p = doc.add_paragraph(style="EH Body")
    add_rich(p, text)
    return p


def bullet(doc, items, numbered=False):
    for i, it in enumerate(items, 1):
        p = doc.add_paragraph(style="EH Body")
        marker = f"{i}) " if numbered else "– "
        add_rich(p, marker + it)


def heading(doc, text, level=1, page_break=True):
    if level == 1 and page_break:
        p = doc.add_paragraph(style="Heading 1")
        p.paragraph_format.page_break_before = True
    else:
        p = doc.add_paragraph(style="Heading 1" if level == 1 else "Heading 2")
    _set_run_font(p.add_run(text), FONT, 14, bold=True)
    return p


def picture(doc, path, width_cm):
    p = doc.add_paragraph(style="EH Figure")
    p.add_run().add_picture(path, width=Cm(width_cm))
    return p


def caption(doc, text, style="EH Caption"):
    p = doc.add_paragraph(style=style)
    add_rich(p, text, size=12)
    return p


def _cell_shading(cell, color):
    tcpr = cell._element.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), color)
    tcpr.append(shd)


def _table_borders(table, color="000000", size=4):
    tblpr = table._element.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), str(size))
        el.set(qn("w:space"), "0")
        el.set(qn("w:color"), color)
        borders.append(el)
    tblpr.append(borders)


def _repeat_header(row):
    trpr = row._tr.get_or_add_trPr()
    el = OxmlElement("w:tblHeader")
    el.set(qn("w:val"), "true")
    trpr.append(el)


def _no_split(row):
    trpr = row._tr.get_or_add_trPr()
    el = OxmlElement("w:cantSplit")
    el.set(qn("w:val"), "true")
    trpr.append(el)


def _fix_grid(t, widths_cm):
    grid = t._tbl.tblGrid
    for i, gc in enumerate(grid.findall(qn("w:gridCol"))):
        gc.set(qn("w:w"), str(int(widths_cm[i] / 2.54 * 1440)))
    tblpr = t._tbl.tblPr
    tw = tblpr.find(qn("w:tblW"))
    if tw is None:
        tw = OxmlElement("w:tblW")
        tblpr.append(tw)
    tw.set(qn("w:w"), str(int(sum(widths_cm) / 2.54 * 1440)))
    tw.set(qn("w:type"), "dxa")
    layout = OxmlElement("w:tblLayout")
    layout.set(qn("w:type"), "fixed")
    tblpr.append(layout)


def table(doc, headers, rows, widths_cm, size=11, align_center_cols=()):
    t = doc.add_table(rows=1, cols=len(headers))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    _table_borders(t)
    hdr = t.rows[0]
    _repeat_header(hdr)
    for i, h in enumerate(headers):
        c = hdr.cells[i]
        c.width = Cm(widths_cm[i])
        c.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        _cell_shading(c, "EFECE6")
        p = c.paragraphs[0]
        p.style = doc.styles["EH Cell"]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        add_rich(p, f"**{h}**", size=size)
    for r in rows:
        row = t.add_row()
        _no_split(row)
        for i, v in enumerate(r):
            c = row.cells[i]
            c.width = Cm(widths_cm[i])
            c.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            lines = str(v).split("\n")
            p = c.paragraphs[0]
            p.style = doc.styles["EH Cell"]
            if i in align_center_cols:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            add_rich(p, lines[0], size=size)
            for ln in lines[1:]:
                p2 = c.add_paragraph(style="EH Cell")
                if i in align_center_cols:
                    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
                add_rich(p2, ln, size=size)
    for i, w in enumerate(widths_cm):
        t.columns[i].width = Cm(w)
    _fix_grid(t, widths_cm)
    # пустой абзац-разделитель после таблицы
    sp = doc.add_paragraph(style="EH Caption")
    sp.paragraph_format.space_after = Pt(2)
    return t


def code_block(doc, code, size=9):
    t = doc.add_table(rows=1, cols=1)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    _table_borders(t, color="B8B2A7", size=4)
    c = t.rows[0].cells[0]
    c.width = Cm(16.4)
    _fix_grid(t, [16.4])
    _cell_shading(c, "F8F7F4")
    lines = code.rstrip("\n").split("\n")
    first = True
    for ln in lines:
        p = c.paragraphs[0] if first else c.add_paragraph()
        first = False
        p.style = doc.styles["EH Code"]
        r = p.add_run(ln.replace("\t", "    ") if ln else " ")
        _set_run_font(r, MONO, size)
    sp = doc.add_paragraph(style="EH Caption")
    sp.paragraph_format.space_after = Pt(2)


def image_row(doc, items, width_cm, cap_text=None):
    """Несколько изображений в одной строке (таблица без рамок), подписи а), б), в) и общая подпись
    внутри той же таблицы, чтобы подпись не отрывалась от изображений при переносе страницы."""
    rows = 3 if cap_text else 2
    t = doc.add_table(rows=rows, cols=len(items))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    _fix_grid(t, [min(16.4 / len(items), width_cm + 0.4)] * len(items))
    for i, (path, sub) in enumerate(items):
        c = t.rows[0].cells[i]
        p = c.paragraphs[0]
        p.style = doc.styles["EH Figure"]
        p.add_run().add_picture(path, width=Cm(width_cm))
        c2 = t.rows[1].cells[i]
        p2 = c2.paragraphs[0]
        p2.style = doc.styles["EH Cell"]
        p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p2.paragraph_format.keep_with_next = True
        add_rich(p2, sub, size=11)
    if cap_text:
        merged = t.rows[2].cells[0].merge(t.rows[2].cells[-1])
        p3 = merged.paragraphs[0]
        p3.style = doc.styles["EH Caption"]
        add_rich(p3, cap_text, size=12)
    for row in t.rows:
        _no_split(row)
        for c in row.cells:
            for p in c.paragraphs:
                p.paragraph_format.keep_with_next = True
    if cap_text:
        for p in t.rows[2].cells[0].paragraphs:
            p.paragraph_format.keep_with_next = False
    return t


def add_field(par, instr, placeholder="1"):
    r1 = par.add_run()
    fc = OxmlElement("w:fldChar")
    fc.set(qn("w:fldCharType"), "begin")
    r1._r.append(fc)
    r2 = par.add_run()
    it = OxmlElement("w:instrText")
    it.set(qn("xml:space"), "preserve")
    it.text = f" {instr} "
    r2._r.append(it)
    r3 = par.add_run()
    fc = OxmlElement("w:fldChar")
    fc.set(qn("w:fldCharType"), "separate")
    r3._r.append(fc)
    r4 = par.add_run(placeholder)
    r5 = par.add_run()
    fc = OxmlElement("w:fldChar")
    fc.set(qn("w:fldCharType"), "end")
    r5._r.append(fc)
    for r in (r1, r2, r3, r4, r5):
        _set_run_font(r, FONT, 12)
    return par


def toc(doc, entries):
    """
    Автоматическое оглавление: поле TOC \\o "1-2" с заранее рассчитанным результатом
    (entries — список (уровень, текст, страница)). В Word его можно обновить клавишей F9.
    """
    tab_pos = Cm(16.5)

    def entry_par(level, text, page):
        p = doc.add_paragraph(style="EH TOC" if level == 1 else "EH TOC2")
        p.paragraph_format.tab_stops.add_tab_stop(tab_pos, alignment=2, leader=1)  # right, dots
        _set_run_font(p.add_run(text), FONT, BASE)
        _set_run_font(p.add_run("\t" + str(page)), FONT, BASE)
        return p

    first = True
    pars = []
    for level, text, page in entries:
        p = entry_par(level, text, page)
        pars.append(p)
    # поле охватывает все строки: begin+instr+separate в первой строке, end — в последней
    p0 = pars[0]
    begin = OxmlElement("w:r")
    fc = OxmlElement("w:fldChar")
    fc.set(qn("w:fldCharType"), "begin")
    begin.append(fc)
    instr = OxmlElement("w:r")
    it = OxmlElement("w:instrText")
    it.set(qn("xml:space"), "preserve")
    it.text = ' TOC \\o "1-2" \\h \\z \\u '
    instr.append(it)
    sep = OxmlElement("w:r")
    fc = OxmlElement("w:fldChar")
    fc.set(qn("w:fldCharType"), "separate")
    sep.append(fc)
    ppr = p0._p.pPr
    idx = list(p0._p).index(ppr) + 1 if ppr is not None else 0
    for k, el in enumerate((begin, instr, sep)):
        p0._p.insert(idx + k, el)
    end = OxmlElement("w:r")
    fc = OxmlElement("w:fldChar")
    fc.set(qn("w:fldCharType"), "end")
    end.append(fc)
    pars[-1]._p.append(end)


def page_number_footer(section):
    section.different_first_page_header_footer = False
    footer = section.footer
    footer.is_linked_to_previous = False
    p = footer.paragraphs[0] if footer.paragraphs else footer.add_paragraph()
    for r in list(p.runs):
        r._r.getparent().remove(r._r)
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Cm(0)
    add_field(p, "PAGE", "2")
