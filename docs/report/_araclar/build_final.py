"""Final raporunu Markdown taslağından .docx olarak üretir (biçim: teslim edilen vize raporu).

Kullanım (proje kökünde):
  python docs/report/_araclar/build_final.py            taslak → docs/report/CEN317_Final_Report_49.docx
                                                        (Word ile kod tablolarını böler, sayfa numaralarını ölçer, PDF alır)
  python docs/report/_araclar/build_final.py --teslim   "BEKLEYENLER" sayfası olmadan
  python docs/report/_araclar/build_final.py --hizli    yalnızca docx (Word ölçümü ve PDF yok)

Kod ekleri her derlemede güncel kaynak dosyalardan, fonksiyon adına göre, değiştirilmeden alınır.
Dikkat: Word'de elle düzenlenen docx bu betikle yeniden üretilirse elle yapılan değişiklikler kaybolur.
"""
import html
import json
import os
import re
import shutil
import struct
import subprocess
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
REPORT = os.path.join(ROOT, "docs", "report")
SRC_MD = os.path.join(REPORT, "CEN317_Final_Report_49_taslak.md")
BASE_DOCX = os.path.join(REPORT, "CEN317_Interim_Report_49.docx")
OUT_DOCX = os.path.join(REPORT, "CEN317_Final_Report_49.docx")
OUT_PDF = os.path.join(REPORT, "CEN317_Final_Report_49.pdf")
STATE = os.path.join(HERE, "_durum.json")  # kod tablosu bölme noktaları ve ölçülen sayfa numaraları
MEASURE_PS1 = os.path.join(HERE, "measure.ps1")

TNR = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>'
CODE_FONT = '<w:rFonts w:ascii="Courier New" w:eastAsia="Times New Roman" w:hAnsi="Courier New" w:cs="Courier New"/>'
EMU_PER_CM = 360000
MAX_W = int(15.0 * EMU_PER_CM)
MAX_H = int(17.0 * EMU_PER_CM)
PAIR_DEFAULT_W = "7.2"  # figpair hücresinde genişlik belirtilmezse (cm)
PAIR_MAX_W = int(7.8 * EMU_PER_CM)  # figpair hücresi için en büyük şekil genişliği
PAIR_CELL_W = 4531  # iki eşit figpair hücresi (toplam 9062 twip)
MIN_TAIL = 4  # bölünen kod tablosunda sonraki sayfaya en az bu kadar satır geçer


def esc(s):
    return html.escape(s, quote=False)


# ---------------------------------------------------------------- satır içi biçim
def rpr(b=False, i=False, sz=None, color="000000", hl=False, font=TNR):
    s = font
    if b:
        s += "<w:b/><w:bCs/>"
    if i:
        s += "<w:i/><w:iCs/>"
    s += f'<w:color w:val="{color}"/>'
    if sz:
        s += f'<w:sz w:val="{sz}"/><w:szCs w:val="{sz}"/>'
    if hl:
        s += '<w:highlight w:val="yellow"/>'
    return f"<w:rPr>{s}</w:rPr>"


def run(text, **kw):
    return f'<w:r>{rpr(**kw)}<w:t xml:space="preserve">{esc(text)}</w:t></w:r>'


def inline(text, b=False, i=False, sz=None, hl=False):
    """**kalın**, *italik*, [[yer tutucu]] (sarı) biçimlerini run'lara çevirir."""
    out = []
    pos = 0
    pat = re.compile(r"\[\[.*?\]\]|\*\*.+?\*\*|\*[^*\s][^*]*?\*")
    for m in pat.finditer(text):
        if m.start() > pos:
            out.append(run(text[pos : m.start()], b=b, i=i, sz=sz, hl=hl))
        tok = m.group(0)
        if tok.startswith("[["):
            out.append(run(tok, b=b, i=i, sz=sz, hl=True))
        elif tok.startswith("**"):
            out.append(run(tok[2:-2], b=True, i=i, sz=sz, hl=hl))
        else:
            out.append(run(tok[1:-1], b=b, i=True, sz=sz, hl=hl))
        pos = m.end()
    if pos < len(text):
        out.append(run(text[pos:], b=b, i=i, sz=sz, hl=hl))
    return "".join(out)


def para(content, ppr="", rpr_mark=None):
    mark = rpr_mark if rpr_mark is not None else rpr()
    return f"<w:p><w:pPr>{ppr}{mark}</w:pPr>{content}</w:p>"


SP240 = '<w:spacing w:line="240" w:lineRule="auto"/>'
BODY_PPR = '<w:spacing w:after="120" w:line="240" w:lineRule="auto"/><w:ind w:firstLine="708"/><w:jc w:val="both"/>'
ABSTRACT_PPR = '<w:spacing w:after="120" w:line="360" w:lineRule="auto"/><w:ind w:firstLine="708"/><w:jc w:val="both"/>'
ITEM_PPR = '<w:spacing w:after="60" w:line="240" w:lineRule="auto"/><w:ind w:left="1068" w:hanging="284"/><w:jc w:val="both"/>'
REF_PPR = '<w:spacing w:line="240" w:lineRule="auto"/><w:ind w:left="709" w:hanging="709"/>'
CENTER_AFTER = '<w:spacing w:after="120" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/>'


def blank(keep_next=False):
    return para("", ("<w:keepNext/>" if keep_next else "") + SP240)


def body(text, ppr=BODY_PPR, hl=False):
    return para(inline(text, hl=hl), ppr)


def heading(text, page_break=False, center=False, hl=False):
    ppr = "<w:keepNext/>" + ("<w:pageBreakBefore/>" if page_break else "") + SP240
    if center:
        ppr += '<w:jc w:val="center"/>'
    return para(run(text, b=True, hl=hl), ppr, rpr(b=True))


def caption(label, text, keep_next):
    ppr = ("<w:keepNext/>" if keep_next else "") + CENTER_AFTER
    return para(run(label + " ", b=True) + inline(text), ppr)


# ---------------------------------------------------------------- tablolar
def data_table(rows, widths):
    total = sum(widths)
    grid = "".join(f'<w:gridCol w:w="{w}"/>' for w in widths)
    tblpr = (
        '<w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="0" w:type="auto"/><w:jc w:val="center"/>'
        '<w:tblBorders><w:top w:val="single" w:sz="8" w:space="0" w:color="auto"/>'
        '<w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '<w:bottom w:val="single" w:sz="8" w:space="0" w:color="auto"/>'
        '<w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '<w:insideH w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '<w:insideV w:val="none" w:sz="0" w:space="0" w:color="auto"/></w:tblBorders>'
        '<w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr>'
    )
    out = [f"<w:tbl>{tblpr}<w:tblGrid>{grid}</w:tblGrid>"]
    for r, cells in enumerate(rows):
        hdr = r == 0
        trpr = '<w:trPr><w:tblHeader/><w:jc w:val="center"/></w:trPr>' if hdr else '<w:trPr><w:cantSplit/><w:jc w:val="center"/></w:trPr>'
        tcs = []
        for c, (w, txt) in enumerate(zip(widths, cells)):
            border = '<w:tcBorders><w:bottom w:val="single" w:sz="4" w:space="0" w:color="auto"/></w:tcBorders>' if hdr else ""
            ppr = '<w:spacing w:before="40" w:after="40"/>' + ('<w:jc w:val="center"/>' if hdr else "")
            tcs.append(
                f'<w:tc><w:tcPr><w:tcW w:w="{w}" w:type="dxa"/>{border}</w:tcPr>'
                + para(inline(txt, b=hdr, sz=20), ppr, rpr(b=hdr, sz=20))
                + "</w:tc>"
            )
        out.append(f"<w:tr>{trpr}{''.join(tcs)}</w:tr>")
    out.append("</w:tbl>")
    assert total <= 9062, f"tablo genişliği {total} > 9062"
    return "".join(out)


def borderless(widths, rows_xml, title=None, center=False):
    grid = "".join(f'<w:gridCol w:w="{w}"/>' for w in widths)
    jc = '<w:jc w:val="center"/>' if center else ""
    cap = f'<w:tblCaption w:val="{title}"/>' if title else ""
    return (
        f'<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="0" w:type="auto"/>{jc}'
        '<w:tblBorders><w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '<w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '<w:bottom w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '<w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '<w:insideH w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '<w:insideV w:val="none" w:sz="0" w:space="0" w:color="auto"/></w:tblBorders>'
        '<w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/>'
        f"{cap}</w:tblPr>"
        f"<w:tblGrid>{grid}</w:tblGrid>{rows_xml}</w:tbl>"
    )


def list_table(header, entries, spacing=20):
    """İçindekiler / tablo / şekil listesi: [(metin, sayfa, düzey, kalın)]"""
    sp = f'<w:spacing w:before="{spacing}" w:after="{spacing}"/>'
    rows = []
    if header is not None:
        b = '<w:tcBorders><w:bottom w:val="single" w:sz="4" w:space="0" w:color="auto"/></w:tcBorders>'
        rows.append(
            f'<w:tr><w:tc><w:tcPr><w:tcW w:w="8362" w:type="dxa"/>{b}</w:tcPr>'
            + para(run(header[0], b=True) if header[0] else "", sp, rpr(b=True))
            + f'</w:tc><w:tc><w:tcPr><w:tcW w:w="710" w:type="dxa"/>{b}</w:tcPr>'
            + para(run(header[1], b=True), sp + '<w:jc w:val="right"/>', rpr(b=True))
            + "</w:tc></w:tr>"
        )
    for text, page, level, bold in entries:
        ind = f'<w:ind w:left="{360 * level}"/>' if level else ""
        rows.append(
            '<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="8362" w:type="dxa"/></w:tcPr>'
            + para(inline(text, b=bold), sp + ind, rpr(b=bold))
            + '</w:tc><w:tc><w:tcPr><w:tcW w:w="710" w:type="dxa"/></w:tcPr>'
            + para(run(str(page), b=bold), sp + '<w:jc w:val="right"/>', rpr(b=bold))
            + "</w:tc></w:tr>"
        )
    return borderless([8362, 710], "".join(rows))


def abbrev_table(abbrevs, symbols):
    sp = '<w:spacing w:before="40" w:after="40"/>'

    def row(a, b, bold=False):
        return (
            '<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="1700" w:type="dxa"/></w:tcPr>'
            + para(run(a, b=bold) if a else "", sp, rpr(b=bold))
            + '</w:tc><w:tc><w:tcPr><w:tcW w:w="7362" w:type="dxa"/></w:tcPr>'
            + para(run(b) if b else "", sp, rpr(b=bold))
            + "</w:tc></w:tr>"
        )

    rows = [row(a, b) for a, b in abbrevs]
    if symbols:
        rows.append(row("Symbols", "", bold=True))
        rows += [row(a, b) for a, b in symbols]
    return borderless([1700, 7362], "".join(rows))


# ---------------------------------------------------------------- kod
KEYWORDS = set(
    "export function const let var return if else for of in while do async await new throw try catch finally "
    "import from type interface extends implements readonly typeof instanceof true false null undefined as default "
    "switch case break continue void keyof enum declare namespace satisfies".split()
)
TOKEN = re.compile(
    r"(?P<c>//.*$)|(?P<s>\"(?:\\.|[^\"\\])*\"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(?P<n>\b\d+(?:\.\d+)?\b)"
    r"|(?P<w>[A-Za-z_$][A-Za-z0-9_$]*)"
)


def highlight(line):
    """TypeScript satırını [(metin, renk)] parçalarına böler (vize raporundaki VS Code renkleri)."""
    parts, pos = [], 0
    for m in TOKEN.finditer(line):
        if m.start() > pos:
            parts.append((line[pos : m.start()], "000000"))
        t = m.group(0)
        if m.group("c"):
            col = "008000"
        elif m.group("s"):
            col = "A31515"
        elif m.group("n"):
            col = "098658"
        elif t in KEYWORDS:
            col = "0000FF"
        elif re.fullmatch(r"[A-Z][A-Za-z0-9]*[a-z][A-Za-z0-9]*|[A-Z]", t):
            col = "267F99"
        else:
            col = "000000"
        parts.append((t, col))
        pos = m.end()
    if pos < len(line):
        parts.append((line[pos:], "000000"))
    merged = []
    for t, c in parts:
        if merged and merged[-1][1] == c:
            merged[-1] = (merged[-1][0] + t, c)
        else:
            merged.append((t, c))
    return merged


def code_para(line, colour=True, in_block=False):
    if not colour:
        segs = [(line, "000000")]
    elif in_block:
        segs = [(line, "008000")]
    else:
        segs = highlight(line)
    runs = "".join(
        f'<w:r>{rpr(sz=18, color=c, font=CODE_FONT)}<w:t xml:space="preserve">{esc(t)}</w:t></w:r>' for t, c in segs if t
    )
    return f"<w:p><w:pPr>{rpr(sz=18, font=CODE_FONT)}</w:pPr>{runs}</w:p>"


def code_tables(key, lines, splits, colour=True):
    """Kod satırlarını bölme noktalarından birden çok tek hücreli tabloya böler."""
    bounds = [0] + sorted(splits) + [len(lines)]
    out = []
    for k in range(len(bounds) - 1):
        part = lines[bounds[k] : bounds[k + 1]]
        while part and not part[0].strip():
            part = part[1:]
        while part and not part[-1].strip():
            part = part[:-1]
        if not part:
            continue
        # cantSplit kullanılmaz: sayfadan uzun bir parça bütünüyle sonraki sayfaya itilir ve boş sayfa kalır.
        # Kısa kuyruklar next_split'teki MIN_TAIL kuralıyla zaten önlenir.
        trpr = ""
        cell, block = [], False
        for l in part:
            st = l.strip()
            opens = st.startswith("/*")
            cell.append(code_para(l, colour, block or opens))
            if opens and "*/" not in st:
                block = True
            elif block and "*/" in st:
                block = False
        cell = "".join(cell)
        rows = f'<w:tr>{trpr}<w:tc><w:tcPr><w:tcW w:w="9062" w:type="dxa"/></w:tcPr>{cell}</w:tc></w:tr>'
        if out:
            out.append(para("", '<w:spacing w:after="0" w:line="240" w:lineRule="auto"/>', "<w:rPr><w:sz w:val=\"12\"/><w:szCs w:val=\"12\"/></w:rPr>"))
        PARTS[f"code:{key}:{bounds[k]}"] = bounds[k + 1] - bounds[k]
        out.append(borderless([9062], rows, title=f"code:{key}:{bounds[k]}"))
    return "".join(out)


PARTS = {}  # kod tablosu başlığı → satır sayısı (baştaki/sondaki boş satırlar dahil)


def extract(path, names):
    src = open(os.path.join(ROOT, path), encoding="utf8").read().split("\n")
    blocks = []
    for name in names:
        start = next(
            (i for i, l in enumerate(src) if re.match(rf"^(?:export )?(?:async )?(?:function|const) {re.escape(name)}\b", l)),
            None,
        )
        if start is None:
            raise SystemExit(f"{path}: {name} bulunamadı")
        end = next(i for i in range(start + 1, len(src)) if re.match(r"^\}[);]*$", src[i]))
        blocks.append(src[start : end + 1])
    lines = []
    for b in blocks:
        if lines:
            lines.append("")
        lines += b
    return lines


# ---------------------------------------------------------------- şekiller
def png_size(path):
    with open(path, "rb") as f:
        d = f.read(24)
    return struct.unpack(">II", d[16:24])


class Media:
    def __init__(self):
        self.items = []  # (rid, zip adı, kaynak yol)

    def add(self, path):
        n = len(self.items) + 1
        rid = f"rIdFig{n}"
        self.items.append((rid, f"media/final_fig{n}.png", path))
        return rid, 6000 + n


def figure(path, opts, media, max_w=MAX_W):
    full = os.path.join(REPORT, path)
    w, h = png_size(full)
    if "width" in opts:
        cx = min(int(float(opts["width"]) * EMU_PER_CM), max_w)
    else:
        cx = max_w
    cy = int(cx * h / w)
    if cy > MAX_H:
        cy = MAX_H
        cx = int(cy * w / h)
    rid, pid = media.add(full)
    name = os.path.basename(path)
    drawing = (
        '<w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">'
        f'<wp:extent cx="{cx}" cy="{cy}"/><wp:effectExtent l="19050" t="19050" r="19050" b="19050"/>'
        f'<wp:docPr id="{pid}" name="Figure {pid}"/>'
        '<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>'
        '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
        '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">'
        f'<pic:nvPicPr><pic:cNvPr id="{pid}" name="{esc(name)}"/><pic:cNvPicPr/></pic:nvPicPr>'
        f'<pic:blipFill><a:blip r:embed="{rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
        f'<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'
        '<a:ln w="6350"><a:solidFill><a:srgbClr val="BFBFBF"/></a:solidFill></a:ln></pic:spPr>'
        "</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing>"
    )
    return para(f"<w:r>{rpr()}{drawing}</w:r>", "<w:keepNext/>" + CENTER_AFTER)


# ---------------------------------------------------------------- Markdown ayrıştırma
def parse_md(text, teslim):
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    meta = {"cover": {}, "abstract": [], "keywords": "", "abbrevs": [], "symbols": []}
    sections = re.split(r"^%% ", text, flags=re.M)
    body_md, todo_md = "", ""
    for sec in sections:
        if not sec.strip():
            continue
        head, _, rest = sec.partition("\n")
        head = head.strip()
        if head == "COVER":
            for l in rest.strip().splitlines():
                k, _, v = l.partition(":")
                meta["cover"][k.strip()] = v.strip()
        elif head == "ABSTRACT":
            meta["abstract"] = [p.strip() for p in rest.strip().split("\n\n") if p.strip()]
        elif head.startswith("KEYWORDS:"):
            meta["keywords"] = head[len("KEYWORDS:") :].strip()
            body_md += rest
        elif head == "ABBREVIATIONS":
            meta["abbrevs"] = [tuple(x.strip() for x in l.split("|", 1)) for l in rest.strip().splitlines() if "|" in l]
        elif head == "SYMBOLS":
            lines = rest.split("\n")
            i = 0
            while i < len(lines) and "|" in lines[i]:
                meta["symbols"].append(tuple(x.strip() for x in lines[i].split("|", 1)))
                i += 1
            body_md += "\n".join(lines[i:])
        elif head == "BEKLEYENLER":
            todo_md = rest
    return meta, body_md, ("" if teslim else todo_md)


def blocks_of(md):
    """Markdown gövdesini blok listesine çevirir."""
    lines = md.split("\n")
    i, out = 0, []
    while i < len(lines):
        l = lines[i]
        s = l.strip()
        if not s:
            i += 1
            continue
        if s == "!tree":
            j = i + 1
            while lines[j].strip() != "!endtree":
                j += 1
            out.append(("tree", lines[i + 1 : j]))
            i = j + 1
            continue
        m = re.match(r"^(#{1,3}) (.+)$", s)
        if m:
            out.append(("h", len(m.group(1)), m.group(2)))
        elif s.startswith("!fig["):
            m = re.match(r"!fig\[(.+?)\]\((.+?)\)(\{.*\})?$", s)
            opts = dict(kv.split("=") for kv in m.group(3)[1:-1].split(",")) if m.group(3) else {}
            out.append(("fig", m.group(1), m.group(2), opts))
        elif s.startswith("!figpair["):
            parts = [p.strip() for p in s[len("!figpair") :].split("||")]
            assert len(parts) == 2, f"figpair iki şekil içermeli: {s}"
            pair = []
            for part in parts:
                m = re.match(r"^\[(.+?)\]\((.+?)\)\s*(\{.*\})?$", part)
                assert m, f"figpair sözdizimi hatalı: {part}"
                raw_opts = m.group(3)[1:-1].strip() if m.group(3) else ""
                opts = dict(tuple(x.strip() for x in kv.split("=", 1)) for kv in raw_opts.split(",")) if raw_opts else {}
                pair.append((m.group(1), m.group(2), opts))
            out.append(("figpair", pair))
        elif s.startswith("!table["):
            m = re.match(r"!table\[(.+?)\]\{(.+?)\}$", s)
            rows = []
            i += 1
            while i < len(lines) and lines[i].strip().startswith("|"):
                cells = [c.strip() for c in lines[i].strip().strip("|").split("|")]
                if not all(re.fullmatch(r"-+", c) for c in cells):
                    rows.append(cells)
                i += 1
            out.append(("table", m.group(1), [int(x) for x in m.group(2).split(",")], rows))
            continue
        elif s.startswith("!listing["):
            key, title, path, names = s[len("!listing[") : -1].split("|")
            out.append(("listing", key, title, path, names.split(",")))
        elif s.startswith("!formula "):
            out.append(("formula", s[len("!formula ") :]))
        elif s.startswith("- "):
            out.append(("item", s[2:]))
        elif re.match(r"^\d+\. ", s):
            out.append(("num", s))
        else:
            buf = [s]
            while i + 1 < len(lines) and lines[i + 1].strip() and not re.match(r"^(#|!|- |\||\d+\. )", lines[i + 1].strip()):
                i += 1
                buf.append(lines[i].strip())
            out.append(("p", " ".join(buf)))
        i += 1
    return out


def split_label(cap):
    m = re.match(r"^((?:Table|Figure) [\dA-Z]+\.\d+\.)\s+(.*)$", cap)
    return m.group(1), m.group(2)


# ---------------------------------------------------------------- belge
def roman(n):
    vals = [(10, "x"), (9, "ix"), (5, "v"), (4, "iv"), (1, "i")]
    s = ""
    for v, r in vals:
        while n >= v:
            s += r
            n -= v
    return s


def build(state, teslim):
    meta, body_md, todo_md = parse_md(open(SRC_MD, encoding="utf8").read(), teslim)
    pages = state.get("pages", {})
    splits = state.get("splits", {})
    media = Media()

    z = zipfile.ZipFile(BASE_DOCX)
    doc = z.read("word/document.xml").decode("utf8")
    head = doc[: doc.find("<w:body>") + len("<w:body>")]
    body_xml = doc[doc.find("<w:body>") + len("<w:body>") : doc.find("</w:body>")]
    els = [m.group(0) for m in re.finditer(r"<w:p[ >].*?</w:p>|<w:tbl>.*?</w:tbl>|<w:sectPr.*?</w:sectPr>", body_xml, re.S)]
    cover = els[:13]
    front_end = els[27]  # ön kısmın bölüm sonu (romen rakamlı numaralar)
    final_sect = els[-1]
    assert "lowerRoman" in front_end and final_sect.startswith("<w:sectPr")
    c = meta["cover"]
    cover = "".join(cover)
    cover = cover.replace(">INTERIM<", ">PROJECT<").replace(">NOVEMBER<", f">{c['month']}<")
    plain = html.unescape("".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", cover)))
    assert "PROJECT REPORT" in plain and c["month"] in plain and c["year"] in plain and c["title"] in plain, plain
    for s in c["students"].split("|"):
        assert s.strip() in plain, s

    def pg(key):
        return pages.get(key, "?")

    # ---- ana metin
    main, toc, tables, figures = [], [], [], []
    first_h1 = True
    section = None
    for b in blocks_of(body_md):
        kind = b[0]
        if kind == "h":
            level, text = b[1], b[2]
            # şablon: tablodan (kod listingi) sonra bir boş satır; başlık doğrudan tabloya yapışmasın
            if level > 1 and main and main[-1].endswith("</w:tbl>"):
                main.append(blank())
            if level == 1:
                section = text
                main.append(heading(text, page_break=not first_h1))
                first_h1 = False
                toc.append((text, pg("h:" + text), 0, True))
            else:
                # Ekler akarak devam eder; şablonda yalnızca APPENDICES başlığı yeni sayfadan başlar
                main.append(heading(text))
                # İçindekiler iki düzeyle sınırlı (3.4.1 gibi alt-alt başlıklar listelenmez), tek sayfaya sığar
                if level <= 2:
                    toc.append((text, pg("h:" + text), level - 1 if not text.startswith("Appendix") else 1, False))
        elif kind == "p":
            if section == "REFERENCES":
                main.append(para(inline(b[1]), REF_PPR))
            else:
                main.append(body(b[1]))
        elif kind == "item":
            main.append(para(inline("– " + b[1]), ITEM_PPR))
        elif kind == "num":
            main.append(para(inline(b[1]), ITEM_PPR))
        elif kind == "formula":
            main.append(para(run(b[1], i=True), CENTER_AFTER))
        elif kind == "fig":
            label, text = split_label(b[1])
            main.append(blank(keep_next=True))
            if b[2].startswith("PLACEHOLDER:"):
                main.append(para(run("[[FIGURE: " + b[2][len("PLACEHOLDER:") :].strip() + "]]", hl=True), "<w:keepNext/>" + CENTER_AFTER))
            else:
                main.append(figure(b[2], b[3], media))
            main.append(caption(label, text, keep_next=False))
            main.append(blank())
            figures.append((f"{label} {text.rstrip('.')}", pg("c:" + label), 0, False))
        elif kind == "figpair":
            main.append(blank(keep_next=True))
            tcs = []
            for cap, path, opts in b[1]:
                label, text = split_label(cap)
                cell_opts = opts if "width" in opts else {**opts, "width": PAIR_DEFAULT_W}
                cell_body = figure(path, cell_opts, media, max_w=PAIR_MAX_W) + caption(label, text, keep_next=False)
                tcs.append(f'<w:tc><w:tcPr><w:tcW w:w="{PAIR_CELL_W}" w:type="dxa"/></w:tcPr>{cell_body}</w:tc>')
                figures.append((f"{label} {text.rstrip('.')}", pg("c:" + label), 0, False))
            row_xml = f'<w:tr><w:trPr><w:cantSplit/><w:jc w:val="center"/></w:trPr>{"".join(tcs)}</w:tr>'
            main.append(borderless([PAIR_CELL_W, PAIR_CELL_W], row_xml, title="figpair", center=True))
            main.append(blank())
        elif kind == "table":
            label, text = split_label(b[1])
            main.append(blank(keep_next=True))
            main.append(caption(label, text, keep_next=True))
            main.append(data_table(b[3], b[2]))
            main.append(blank())
            tables.append((f"{label} {text.rstrip('.')}", pg("c:" + label), 0, False))
        elif kind == "listing":
            key, title, path, names = b[1:]
            lines = extract(path, names)
            main.append(blank(keep_next=True))
            ppr = "<w:keepNext/>" + ("<w:pageBreakBefore/>" if key in state.get("newpage", []) else "") + SP240
            cap = run(f"Listing {key}. ", b=True) + run(f"{title} — ") + run(path, i=True)
            main.append(para(cap, ppr))
            main.append(code_tables(key, lines, splits.get(key, [])))
        elif kind == "tree":
            main.append(code_tables("tree", b[1], splits.get("tree", []), colour=False))
    # Belge tabloyla biterse Word arkasına zorunlu bir paragraf koyar; dolu sayfada boş bir son sayfa açmasın diye 1 pt
    if main and main[-1].endswith("</w:tbl>"):
        main.append('<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/></w:rPr></w:pPr></w:p>')
    if todo_md:
        main.append(heading("BEKLEYENLER (teslimden önce silinecek, docs/report/CEN317_Final_Report_49_taslak.md)", page_break=True, hl=True))
        for b in blocks_of(todo_md):
            if b[0] in ("p", "num", "item"):
                main.append(para(inline(b[-1] if b[0] != "item" else "– " + b[1], hl=True), ITEM_PPR))

    # ---- ön kısım
    front = []
    front.append(heading("PROJECT ABSTRACT", center=True))
    front += [para(inline(p), ABSTRACT_PPR) for p in meta["abstract"]]
    front.append(blank())
    front.append(para(run("Keywords: ", b=True) + run(meta["keywords"]), SP240))
    front.append(heading("CONTENTS", page_break=True, center=True))
    toc_rows = [(t, pg(k), 0, True) for t, k in FRONT_KEYS] + toc
    front.append(list_table(("", "Page"), toc_rows, spacing=10))
    front.append(heading("ABBREVIATIONS AND SYMBOLS", page_break=True, center=True))
    front.append(abbrev_table(meta["abbrevs"], meta["symbols"]))
    front.append(heading("LIST OF TABLES", page_break=True, center=True))
    front.append(list_table(("Table", "Page"), tables, spacing=40))
    front.append(heading("LIST OF FIGURES", page_break=True, center=True))
    front.append(list_table(("Figure", "Page"), figures, spacing=40))

    xml = head + cover + "".join(front) + front_end + "".join(main) + final_sect + "</w:body></w:document>"
    return xml, media, z


def write_docx(xml, media, z, out):
    rels = z.read("word/_rels/document.xml.rels").decode("utf8")
    keep = set(re.findall(r'r:embed="(rId\d+)"', xml)) | set(re.findall(r'r:id="(rId\d+)"', xml))
    def keep_rel(m):
        rid = re.search(r'Id="(\w+)"', m.group(0)).group(1)
        is_img = "/relationships/image" in m.group(0)
        return m.group(0) if (not is_img or rid in keep) else ""
    rels = re.sub(r"<Relationship [^>]*/>", keep_rel, rels)
    used_media = set(re.findall(r'Target="(media/[^"]+)"', rels))
    new = "".join(
        f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="{name}"/>'
        for rid, name, _ in media.items
    )
    rels = rels.replace("</Relationships>", new + "</Relationships>")
    tmp = out + ".tmp"
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as o:
        for item in z.infolist():
            n = item.filename
            if n.startswith("word/media/") and n[len("word/") :] not in used_media:
                continue
            if n == "word/document.xml":
                o.writestr(n, xml)
            elif n == "word/_rels/document.xml.rels":
                o.writestr(n, rels)
            elif n == "docProps/core.xml":
                core = z.read(n).decode("utf8")
                core = re.sub(r"<dc:title>.*?</dc:title>", "<dc:title>CEN317 Final Report - Project 49</dc:title>", core)
                o.writestr(n, core)
            else:
                info = zipfile.ZipInfo(n, date_time=item.date_time)
                info.compress_type = zipfile.ZIP_DEFLATED
                o.writestr(info, z.read(n))
        for _, name, path in media.items:
            o.write(path, "word/" + name)
    os.replace(tmp, out)


# ---------------------------------------------------------------- Word ile ölçüm
def measure(docx, pdf=None):
    args = ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", MEASURE_PS1, "-Path", docx]
    if pdf:
        args += ["-Pdf", pdf]
    r = subprocess.run(args, capture_output=True, text=True, encoding="utf-8")
    if r.returncode != 0:
        raise SystemExit("Word ölçümü başarısız:\n" + r.stdout + r.stderr)
    return json.loads(r.stdout[r.stdout.find("{") :])


FRONT_KEYS = [("PROJECT ABSTRACT", "f:abstract"), ("CONTENTS", "f:contents"), ("ABBREVIATIONS AND SYMBOLS", "f:abbrev"),
              ("LIST OF TABLES", "f:tables"), ("LIST OF FIGURES", "f:figures")]


def compute_pages(m):
    out = {}
    for it in m["paras"]:
        t, p, sec = it["t"], it["p"], it["s"]
        disp = roman(p) if sec == 2 else str(p)
        out.setdefault("h:" + t, disp)
        mm = re.match(r"^((?:Table|Figure) [\dA-Z]+\.\d+\.)", t)
        if mm:
            out.setdefault("c:" + mm.group(1), disp)
    for title, key in FRONT_KEYS:
        out[key] = out.get("h:" + title, "?")
    return out


def next_split(state, m):
    """Sayfa sınırını aşan ilk kod tablosu için bölme noktası ekler. Değişiklik olduysa True."""
    for t in m["code"]:
        if not t.get("firstNext"):
            continue
        key, start = t["title"].split(":")[1], int(t["title"].split(":")[2])
        n, p = PARTS[t["title"]], t["firstNext"]  # p: sonraki sayfadaki ilk paragraf (1 tabanlı)
        if p - 1 >= n:
            continue
        if p - 1 < MIN_TAIL and start == 0:
            # sayfa sonunda yalnızca birkaç satır kalıyor: listeleme yeni sayfadan başlasın
            if key not in state.setdefault("newpage", []):
                state["newpage"].append(key)
                return True
            continue
        cut = p - 1
        if n - cut < MIN_TAIL:
            cut = max(1, n - MIN_TAIL)
        line = start + cut
        lst = state.setdefault("splits", {}).setdefault(key, [])
        if line not in lst:
            lst.append(line)
            return True
    return False


def main():
    teslim = "--teslim" in sys.argv
    hizli = "--hizli" in sys.argv
    state = json.load(open(STATE, encoding="utf8")) if os.path.exists(STATE) and "--sifirla" not in sys.argv else {}
    if not hizli:
        state["splits"], state["newpage"] = {}, []
    work = os.path.join(HERE, "_calisma.docx")
    xml, media, z = build(state, teslim)
    write_docx(xml, media, z, work if not hizli else OUT_DOCX)
    if hizli:
        print("docx yazıldı (ölçümsüz):", OUT_DOCX)
        return
    for it in range(60):
        m = measure(work)
        if not next_split(state, m):
            break
        print(f"  bölme {it + 1}: {state['splits']} yeni sayfa: {state.get('newpage')}")
        xml, media, z = build(state, teslim)
        write_docx(xml, media, z, work)
    for it in range(4):
        state["pages"] = compute_pages(m)
        xml, media, z = build(state, teslim)
        write_docx(xml, media, z, work)
        m = measure(work)
        if compute_pages(m) == state["pages"]:
            break
    write_docx(xml, media, z, OUT_DOCX)
    m = measure(OUT_DOCX, pdf=OUT_PDF)
    json.dump(state, open(STATE, "w", encoding="utf8"), ensure_ascii=False, indent=1)
    got = compute_pages(m)
    bad = [k for k, v in state["pages"].items() if got.get(k) != v]
    missing = [k for k in state["pages"] if state["pages"][k] == "?"]
    if missing:
        print("sayfası bulunamayan:", missing)
    print(f"Sayfa: {m['total']} (gövde {m['bodyPages']}) · yer tutucu: {xml.count('[[')} · ölçüm farkı: {bad or 'yok'}")
    print("yazıldı:", OUT_DOCX, OUT_PDF)


if __name__ == "__main__":
    main()
