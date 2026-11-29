"""Üretilen docx'i denetler: kod ekleri kaynak dosyalarla birebir aynı mı, kaç yer tutucu ([[...]]) kaldı.
Kullanım: python docs/report/_araclar/kontrol.py"""
import html
import os
import re
import sys
import zipfile

sys.path.insert(0, os.path.dirname(__file__))
import build_final as b  # noqa: E402

x = zipfile.ZipFile(b.OUT_DOCX).read("word/document.xml").decode("utf8")
got = {}
for t in re.findall(r"<w:tbl>.*?</w:tbl>", x, re.S):
    m = re.search(r'<w:tblCaption w:val="code:([^:]+):\d+"/>', t)
    if not m:
        continue
    for p in re.findall(r"<w:p>.*?</w:p>", t, re.S):
        got.setdefault(m.group(1), []).append(html.unescape("".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", p))))

md = re.sub(r"<!--.*?-->", "", open(b.SRC_MD, encoding="utf8").read(), flags=re.S)
ok = True
for key, _title, path, names in re.findall(r"!listing\[([^|]+)\|([^|]+)\|([^|]+)\|([^\]]+)\]", md):
    want = [l for l in b.extract(path, names.split(",")) if l.strip()]
    have = [l for l in got.get(key, []) if l.strip()]
    same = want == have
    ok &= same
    print(f"Listing {key}: {'aynı' if same else 'FARKLI'} ({len(have)} satır) {path}")
    if not same:
        for i, (w, h) in enumerate(zip(want, have)):
            if w != h:
                print("   ilk fark, satır", i + 1, "\n   kaynak:", repr(w), "\n   docx:  ", repr(h))
                break
plain = html.unescape("".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", x)))
print("yer tutucu ([[):", plain.count("[["))
sys.exit(0 if ok else 1)
