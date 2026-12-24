# The pilot's papers in one language as one Word file, for a clinic that has to change the words, or a translator who has to
# put them right: python3 word.py <out.docx> <en|hi|gu> <paper.html>...
# It reads the finished pages, so nothing is written twice. Plain on purpose: Arial, real headings, lists and tables, boxes to
# tick and lines to write on. Each paper is a section with a foot and page numbers of its own. The drawings stay in the PDFs.
# The bright lines down both sides come along: they're there for someone who misses one side, whoever changes the words.
import re
import sys
from datetime import datetime
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_ROW_HEIGHT_RULE, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_LINE_SPACING, WD_TAB_ALIGNMENT, WD_TAB_LEADER
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Mm, Pt, RGBColor
from lxml import html

NIGHT, SOFT, WIDE = RGBColor(0x2A, 0x11, 0x40), RGBColor(0x4A, 0x35, 0x60), 170
SIZE = {"pilot-information-sheet": 14, "pilot-consent-form": 12, "pilot-home-card": 11.5, "pilot-last-questions": 11.5, "pilot-volunteers": 11.5, "pilot-visit-form": 10.5, "pilot-one-person": 10.5, "pilot-harm-form": 10.5, "pilot-list": 10}
# How wide each kind of table's columns are, in mm: by the table's own class, or else by how many columns it has.
WIDTHS = {"hours": [140, 30], "sizes": [28, 46, 48, 48], "m": [80, 36, 54], "v": [38, 132], "c": [44, 56, 70], "k": [54, 36, 80], "does": [44, 46, 38, 42], "p": [84, 46, 40], "a": [17, 47, 106],
          "calls": [70, 20, 20, 20, 20, 20], "sus": [120, 10, 10, 10, 10, 10], "list": [14, 17, 28, 13, 17, 16, 14, 14, 26, 11], "wrong": [18, 16, 68, 68], 3: [80, 36, 54], 4: [80, 30, 30, 30], 6: [10, 34, 15, 15, 16, 80]}
BRIGHT = ("pilot-information-sheet", "pilot-consent-form")
BLANK, BOX = "_" * 16, "\u2610"
out, lang, *files = sys.argv[1:]
# Word sets Hindi and Gujarati as "complex script", with a font, a size and a weight of its own. Nirmala UI comes with Windows.
LETTERS, PAGE, STOP = "Arial" if lang == "en" else "Nirmala UI", {"en": "Page", "hi": "पेज", "gu": "પાનું"}[lang], "। " if lang == "hi" else ". "
doc = Document()


def sized(font, size=None, bold=None):
    """The same size and weight for both kinds of letters."""
    font.bold, font.cs_bold = bold, bold
    if size:
        font.size = Pt(size)
        rPr = font.element.get_or_add_rPr()
        for old in rPr.findall(qn("w:szCs")):
            rPr.remove(old)
        other = OxmlElement("w:szCs")
        other.set(qn("w:val"), str(round(size * 2)))
        rPr.find(qn("w:sz")).addnext(other)


def style(name, size, bold=False, before=0, after=4, line=1.2, color=NIGHT):
    s = doc.styles[name]
    s.font.name, s.font.italic, s.font.color.rgb = "Arial", False, color
    sized(s.font, size, bold)
    fonts = s.element.get_or_add_rPr().get_or_add_rFonts()
    for k in ("w:ascii", "w:hAnsi", "w:eastAsia"):
        fonts.set(qn(k), "Arial")
    fonts.set(qn("w:cs"), LETTERS)
    for k in ("w:asciiTheme", "w:hAnsiTheme", "w:cstheme", "w:eastAsiaTheme"):
        fonts.attrib.pop(qn(k), None)
    f = s.paragraph_format
    f.space_before, f.space_after, f.line_spacing = Pt(before), Pt(after), line
    return s


speaks = OxmlElement("w:lang")
speaks.set(qn("w:val"), "en-GB")
if lang != "en":
    speaks.set(qn("w:bidi"), f"{lang}-IN")
style("Normal", 11).element.get_or_add_rPr().append(speaks)
style("Heading 1", 24, True, 0, 6, 1.05)
style("Heading 2", 15, True, 10, 2, 1.05)
style("Heading 3", 12, True, 7, 2, 1.1)
style("List Bullet", 11, after=2)
style("Header", 9.5, True)
style("Footer", 9 if lang == "en" else 8.5, color=SOFT)


def cls(el):
    return (el.get("class") or "").split() if isinstance(el.tag, str) else []


def kids(el):
    return [k for k in el if isinstance(k.tag, str)]


def pieces(el, bold=False):
    """The words inside something, as (text, bold, raised) in order."""
    if not isinstance(el.tag, str) or el.tag in ("svg", "ul", "ol", "table"):
        return
    c = cls(el)
    if "box" in c:
        yield (f"   {BOX} ", False, False)
        return
    if "blank" in c:
        yield (BLANK[:6] if "13mm" in (el.get("style") or "") else BLANK, False, False)      # a number, or a name
        return
    here = bold or el.tag in ("b", "strong", "dt", "th", "h2", "h3")
    raised = el.tag == "sup"
    if "you" in c:
        yield (f" [{el.text}] ", True, False)
        return
    if el.text:
        yield (el.text, here, raised)
    for kid in el:
        if kid.tag == "br" or kid.tag == "p" and kid.getprevious() is not None:
            yield ("\n", False, False)
        # On paper a new line or a gap keeps these apart; here it takes a full stop or a few spaces.
        if kid.tag == "span" and kid.getprevious() is None and (el.text or "")[-1:].strip():
            yield ("   ", False, False)
        elif kid.tag == "span" and kid.getprevious() is not None and not kid.getprevious().tail and ("next" in c or kid.getprevious().tag == "b"):
            yield ("\n" if "next" in c else "  ", False, False)
        yield from pieces(kid, here)
        if kid.tail:
            # "17 hours" and "of yours" are two lines on paper, and one here.
            stop = STOP if kid.tag == "b" and "before" in cls(el.getparent()) or "d" in cls(kid) and el.tag == "th" else ": " if kid.tag == "b" and kid.tail[:1].isalnum() else ""
            yield (stop + kid.tail, here, raised)


def write(p, parts, size=None, to=None):
    """Words into a paragraph. `to`: how far, in mm, a blank at the very end runs, as a line to write on."""
    parts = [x for x in parts if x[0]]
    if to and parts and parts[-1][0] == BLANK:
        # In a table, LibreOffice only draws the line when something follows it. A space of no width is enough.
        parts = [*[(BLANK[:6] if t == BLANK else t, b, r) for t, b, r in parts[:-1]], ("\t\u200b", False, False)]
        p.paragraph_format.tab_stops.add_tab_stop(Mm(to), WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.LINES)
    fresh = True
    for text, bold, raised in parts:
        text = text.lstrip(" ") if fresh else text
        for bit in re.split(f"({BOX})", text):
            if not bit:
                continue
            fresh = False
            r = p.add_run(bit)
            sized(r.font, size and size + (2 if bit == BOX else 0), bold or None)
            r.font.superscript = raised or None
            if bit == BOX:
                r.font.name = "Segoe UI Symbol"
    return p


def words(el):
    return "".join(t for t, _, _ in pieces(el)).strip()


def gap(points):
    """Word needs a paragraph after a table. This one is only as tall as the space it leaves."""
    f = doc.add_paragraph().paragraph_format
    f.space_after, f.line_spacing_rule, f.line_spacing = Pt(0), WD_LINE_SPACING.EXACTLY, Pt(points)


def table(rows, widths, size, height=0, lines=True, last=0, after=8):
    """`height` and `last`: at least this tall, in mm, for every row and for the last one. The rows stay on one page."""
    t = doc.add_table(rows=0, cols=len(widths))
    t.autofit, t.alignment = False, WD_TABLE_ALIGNMENT.LEFT
    if lines:
        t.style = "Table Grid"
    for col, w in zip(t.columns, widths):
        col.width = Mm(w)
    for n, r in enumerate(rows):
        row, tall = t.add_row(), last if last and n == len(rows) - 1 else height
        if tall:
            row.height, row.height_rule = Mm(tall), WD_ROW_HEIGHT_RULE.AT_LEAST
        row._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
        cells, room = row.cells, [*widths[:len(r) - 1], sum(widths[len(r) - 1:])]
        for i, w in enumerate(widths):
            cells[i].width = Mm(w)
        if len(r) < len(widths):                                 # the last one takes the columns that are left
            cells[len(r) - 1].merge(cells[-1])
        for i, c in enumerate(r):
            f = write(cells[i].paragraphs[0], list(c), size, None if lines else room[i] - 6).paragraph_format
            f.space_before, f.space_after, f.line_spacing, f.keep_with_next = Pt(2), Pt(2), 1.1, n < len(rows) - 1
    gap(after)
    return t


def hang(p, mm):
    """What follows the tab lines up under itself."""
    f = p.paragraph_format
    f.left_indent, f.first_line_indent = Mm(mm), Mm(-mm)
    f.tab_stops.add_tab_stop(Mm(mm))
    return p


def ticks(el, size, bold=False):
    """A box, then its words, however many of them there are."""
    line = []
    for t, b, r in [*pieces(el), (BOX, False, False)]:
        if BOX in t:
            if any(x[0].strip() for x in line):
                write(hang(doc.add_paragraph(), 8), [(f"{BOX}\t", False, False), *line], size).paragraph_format.space_after = Pt(1.5)
            line = []
        else:
            line.append((t, b or bold, r))


def grid(el, size):
    """Places to fill in, side by side as on paper."""
    c = cls(el)
    widths = [78, 46, 46] if "first" in c else [66, 104] if "test" in c else [50, 62, 58] if "g3" in c else [WIDE / 2] * 2 if "g2" in c else [WIDE]
    cells = [[*pieces(k)] for k in kids(el)]
    for parts in cells:                                          # the name of the field, then a gap
        parts[0] = (parts[0][0] + "  ", False, False)
    rows = [cells[i:i + len(widths)] for i in range(0, len(cells), len(widths))]
    table([r + [[]] * (len(widths) - len(r)) for r in rows], widths, size, height=6.6, lines=False, after=1)


def signs(el, size):
    """Name, signature and date, with room to write, and a box for a thumb when there is one."""
    fields = el.find_class("fields")
    labels = [words(x) for x in kids(fields[0] if fields else el)]
    thumb = el.find_class("thumb")
    if thumb:
        labels.append(words(thumb[0]))
    widths = [48, 52, 30, 40] if thumb else [62, 68, 40]
    table([[[(t, False, False)] for t in labels], [[]] * len(labels)], widths, min(size, 10), last=22 if thumb else 10, after=2)


BLOCKS = ("p", "div", "section", "ul", "ol", "dl", "table", "h1", "h2", "h3")
HEADS = {"h1": 1, "h2": 2, "h3": 3}


def walk(el, size):
    """Blocks, in the order they're read."""
    if not isinstance(el.tag, str) or el.tag in ("svg", "header", "footer") or el.tag == "i" and "notes" not in cls(el.getparent()):
        return
    c = cls(el)
    if el.tag in HEADS:
        head = doc.add_heading(words(el), HEADS[el.tag])
        head.paragraph_format.page_break_before = "form" in cls(el.getparent()) or None      # the volunteers' form, on a page of its own
    elif el.tag == "i":
        write(doc.add_paragraph(), [(BLANK, False, False)], size, WIDE).paragraph_format.space_before = Pt(6)
    elif el.tag == "table":
        # A cell that holds nothing but a line to write on is empty here: the table draws the lines.
        rows = [[[] if all(x[0] == BLANK for x in td) else td for td in ([*pieces(k)] for k in kids(tr))] for tr in el.iter("tr")]
        most = max(len(r) for r in rows)
        table(rows, WIDTHS[next((k for k in c if k in WIDTHS), most)], min(size, 9 if most > 6 else 10 if most > 3 else 11), height=0 if all(any(r) for r in rows) and not el.find_class("tick") else 8)
    elif "g" in c:
        grid(el, size)
    elif "call" in c:
        table([[[*pieces(k)] for k in kids(el)]], [WIDE / 2] * 2, size, height=9, lines=False, after=1)
    elif "sign" in c:
        for k in el.iterdescendants():
            if k.tag == "h2" or k.tag == "p":
                walk(k, 10.5)
            elif "as" in cls(k):
                for li in k:
                    ticks(li, 10.5)
        signs(el, size)
    elif "lines" in c:
        for li in el:
            ticks(li, size + (3 if "yes" in cls(li) else 0), "yes" in cls(li))
    elif "check" in c or "done" in c:
        ticks(el, size)
    elif "ends" in c:                                            # what 1 and 5 mean, which the line above the table says too
        return
    elif el.tag == "p" or "which" in c:
        strong = "q" in c or "under" in c
        write(doc.add_paragraph(), [(t, b or strong, r) for t, b, r in pieces(el)], size + (2 if "q" in c else 0))
    elif el.tag == "b":
        write(doc.add_paragraph(), pieces(el), size).paragraph_format.keep_with_next = True
    elif "who" in c or "hand" in c:
        table([[[*pieces(k)] for k in kids(d)] for d in el], [70, 100] if "who" in c else [115, 55], size, height=9 if "who" in c else 0, lines="hand" in c, after=4)
    elif "asks" in c:
        table([[[*pieces(k)] for k in kids(li)] for li in el], [74, 32, 32, 32], size, height=9, lines=False, after=2)
    elif "ask" in c:
        table([[[*pieces(k)] for k in kids(d)] for d in el], [58, 64, 48], size, height=11, lines=False, after=2)
    elif el.tag in ("ul", "ol"):
        for li in el:
            blocks = [k for k in li if k.tag in ("h3", "p")]
            if blocks:
                for k in blocks:
                    walk(k, size)
            elif el.tag == "ul":
                write(doc.add_paragraph(style="List Bullet"), pieces(li), size)
            else:
                # Numbered by hand: Word would go on counting from the list before, and the small numbers in the text point here.
                p = hang(doc.add_paragraph(), 7)
                p.paragraph_format.space_after = Pt(2)
                write(p, [(f"{li.getparent().index(li) + 1}\t", True, False), *[(t if i else t.lstrip("0123456789"), b, r) for i, (t, b, r) in enumerate(pieces(li))]], size)
    elif el.tag == "dl":
        # Some lists keep each pair in a box of its own, others don't.
        loose = [k for k in el if k.tag in ("dt", "dd")]
        if loose:
            write(doc.add_paragraph(), [(", ".join(f"{words(a)} {words(b)}" for a, b in zip(loose[::2], loose[1::2])) + ".", False, False)], size)
        for d in [] if loose else el:
            dt, *rest = kids(d)
            write(doc.add_paragraph(), [(words(dt) + ". ", True, False), *[x for k in rest for x in (*pieces(k), (" ", False, False))]], size)
    elif el.tag == "div" and not any(k.tag in BLOCKS for k in el.iterdescendants()):
        write(doc.add_paragraph(), pieces(el), size)
    else:
        for kid in el:
            walk(kid, size)
            if kid.tail and kid.tail.strip():
                doc.add_paragraph(kid.tail.strip())


def field(p, code):
    """Something Word works out, like the number of the page."""
    for kind, text in (("begin", None), (None, code), ("end", None)):
        r = p.add_run()
        e = OxmlElement("w:fldChar" if kind else "w:instrText")
        e.set(qn("w:fldCharType"), kind) if kind else setattr(e, "text", text)
        r._r.append(e)


def start(n, page, name):
    """A paper's own section: A4, its own foot, its own page numbers, and the bright lines where it has them."""
    sec = doc.add_section(WD_SECTION.NEW_PAGE) if n else doc.sections[0]
    sec.page_width, sec.page_height = Mm(210), Mm(297)
    sec.left_margin = sec.right_margin = Mm(20)
    sec.top_margin, sec.bottom_margin, sec.header_distance, sec.footer_distance = Mm(20), Mm(17), Mm(10), Mm(9)
    size = sec._sectPr.find(qn("w:pgMar"))
    for old in sec._sectPr.findall(qn("w:pgBorders")) + sec._sectPr.findall(qn("w:pgNumType")):
        sec._sectPr.remove(old)
    count = OxmlElement("w:pgNumType")
    count.set(qn("w:start"), "1")
    size.addnext(count)
    if name in BRIGHT:
        box = OxmlElement("w:pgBorders")
        box.set(qn("w:offsetFrom"), "page")
        for side in ("left", "right"):
            line = OxmlElement(f"w:{side}")
            for k, v in (("val", "single"), ("sz", "96"), ("space", "22"), ("color", "FFB11A")):
                line.set(qn(f"w:{k}"), v)
            box.append(line)
        size.addnext(box)
    sec.footer.is_linked_to_previous = False
    foot, (says, fill) = sec.footer.paragraphs[0], kids(page.find_class("foot")[0])
    own, english = re.split("[,.।]", says.text)[0], says.find("span")
    file = english.text if english is not None else re.search(r"Purna’s draft [^.]+", says.text_content()).group()
    foot.add_run(f"{own}{STOP}{file}. {fill.text.strip()} _____ {fill[0].tail.strip()} ________   {PAGE} ")
    field(foot, "PAGE")


for n, f in enumerate(files):
    page, name = html.parse(f, html.HTMLParser(encoding="utf-8")).getroot(), re.sub(r"(-hi|-gu)?\.html$", "", f.split("/")[-1])
    if not n:
        top = page.find_class("draft")[0]
        doc.sections[0].header.paragraphs[0].add_run(STOP.join([top.text, *(k.text for k in kids(top))]))
    start(n, page, name)
    for at, body in enumerate(page.find_class("body")):
        for kid in body:
            if at and kid.tag == "h1":                               # the back of the consent form
                doc.add_page_break()
            walk(kid, SIZE.get(name, 11) - (0.5 if lang != "en" and name != "pilot-information-sheet" else 0))
doc.core_properties.title = "The first pilot of Purna: the papers" + {"en": ", to change", "hi": " in Hindi, for the translator", "gu": " in Gujarati, for the translator"}[lang]
doc.core_properties.author, doc.core_properties.language = "Harsh Bhanushali", "en-GB" if lang == "en" else f"{lang}-IN"
doc.core_properties.created = doc.core_properties.modified = datetime(2026, 12, 24)   # the day of our draft: the template says 2013
doc.core_properties.comments = ""
doc.save(out)
print("made", out)
