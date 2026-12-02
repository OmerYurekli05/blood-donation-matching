"""shots.mjs'in çektiği tam sayfa görüntülerden rapordaki kırpılmış şekilleri üretir.
Arayüz değişirse (ör. F14 rozetleri, #133 arayüz yenilemesi) koordinatlar görüntüye ya da tarayıcıda
1100 px genişlikte ölçülen kutu konumlarına (x2) bakılarak güncellenir.
Biçim: kaynak, hedef, x, y, genişlik, yükseklik (piksel; 0 = sona kadar)."""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from png import crop  # noqa: E402

D = os.path.join(os.path.dirname(__file__), "..", "sekiller", "final")
# Tam sayfa ekranlarda içerik x = 230 ile 1970 arasında; üstte menü (~180 px), altta "Gizlilik" alt bilgisi
# (~185 px) kesilir. FULL değeri bu durumda yüksekliği görüntünün boyundan hesaplatır.
FULL = -1
CROPS = [
    ("f_request_detail.png", "c_detail_summary.png", 222, 456, 1736, 888),
    ("f_request_detail.png", "c_detail_map.png", 222, 1768, 1736, 844),
    ("f_request_detail.png", "c_detail_list.png", 222, 2640, 1736, 3424),
    ("f_email.png", "c_email.png", 40, 170, 1725, 1995),
    ("f_email_requester.png", "c_email_requester.png", 40, 170, 1725, 1720),
    ("f_respond.png", "c_respond.png", 520, 180, 1160, 800),
    ("f_respond_confirm.png", "c_respond_confirm.png", 520, 180, 1160, 720),
    ("f_register.png", "c_register.png", 230, 180, 1740, FULL),
    ("f_create.png", "c_create.png", 230, 180, 1740, FULL),
    ("f_donor.png", "c_donor.png", 230, 180, 1740, FULL),
    ("f_donor_incoming.png", "c_donor_incoming.png", 240, 1860, 1720, FULL),
    ("f_my_requests.png", "c_my_requests.png", 230, 180, 1740, FULL),
    ("f_admin.png", "c_admin.png", 0, 0, 0, 1530),
    ("f_request_detail_en.png", "c_detail_en.png", 222, 210, 1736, 1150),
]


def png_height(path):
    with open(path, "rb") as f:
        return int.from_bytes(f.read(24)[20:24], "big")


for src, dst, x, y, w, h in CROPS:
    path = os.path.join(D, src)
    if os.path.exists(path):
        if h == FULL:
            h = png_height(path) - y - 185
        crop(path, os.path.join(D, dst), x, y, w, h)
