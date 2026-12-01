"""shots.mjs'in çektiği tam sayfa görüntülerden rapordaki kırpılmış şekilleri üretir.
Arayüz değişirse (ör. F14 talep detayına rozet ekler) koordinatlar görüntüye bakılarak güncellenir.
Biçim: kaynak, hedef, x, y, genişlik, yükseklik (piksel; 0 = sona kadar)."""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from png import crop  # noqa: E402

D = os.path.join(os.path.dirname(__file__), "..", "sekiller", "final")
# Tam sayfa ekranlarda içerik x = 240 ile 1960 arasında; üstte menü (130 px), altta "Gizlilik" alt bilgisi
# (~115 px) kesilir. FULL değeri bu durumda yüksekliği görüntünün boyundan hesaplatır.
FULL = -1
CROPS = [
    ("f_request_detail.png", "c_detail_summary.png", 240, 380, 1720, 885),
    ("f_request_detail.png", "c_detail_map.png", 240, 1695, 1720, 795),
    ("f_request_detail.png", "c_detail_list.png", 240, 2530, 1720, 2850),
    ("f_email.png", "c_email.png", 40, 170, 1725, 1995),
    ("f_email_requester.png", "c_email_requester.png", 40, 170, 1725, 1720),
    ("f_respond.png", "c_respond.png", 540, 190, 1120, 750),
    ("f_respond_confirm.png", "c_respond_confirm.png", 520, 180, 1160, 720),
    ("f_register.png", "c_register.png", 240, 130, 1720, FULL),
    ("f_create.png", "c_create.png", 240, 130, 1720, FULL),
    ("f_donor.png", "c_donor.png", 240, 130, 1720, FULL),
    ("f_donor_incoming.png", "c_donor_incoming.png", 240, 1860, 1720, FULL),
    ("f_my_requests.png", "c_my_requests.png", 240, 130, 1720, FULL),
    ("f_admin.png", "c_admin.png", 0, 0, 0, 1530),
    ("f_request_detail_en.png", "c_detail_en.png", 240, 130, 1720, 1140),
]


def png_height(path):
    with open(path, "rb") as f:
        return int.from_bytes(f.read(24)[20:24], "big")


for src, dst, x, y, w, h in CROPS:
    path = os.path.join(D, src)
    if os.path.exists(path):
        if h == FULL:
            h = png_height(path) - y - 115
        crop(path, os.path.join(D, dst), x, y, w, h)
