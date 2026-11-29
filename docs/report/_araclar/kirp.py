"""shots.mjs'in çektiği tam sayfa görüntülerden rapordaki kırpılmış şekilleri üretir.
Arayüz değişirse (ör. F14 talep detayına rozet ekler) koordinatlar görüntüye bakılarak güncellenir.
Biçim: kaynak, hedef, x, y, genişlik, yükseklik (piksel; 0 = sona kadar)."""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from png import crop  # noqa: E402

D = os.path.join(os.path.dirname(__file__), "..", "sekiller", "final")
CROPS = [
    ("f_request_detail.png", "c_detail_summary.png", 240, 380, 1720, 900),
    ("f_request_detail.png", "c_detail_map.png", 240, 1695, 1720, 805),
    ("f_request_detail.png", "c_detail_list.png", 240, 2530, 1720, 1775),
    ("f_email.png", "c_email.png", 40, 170, 1725, 1995),
    ("f_respond.png", "c_respond.png", 540, 190, 1120, 750),
    ("f_register.png", "c_register.png", 240, 130, 1720, 2735),
    ("f_create.png", "c_create.png", 240, 130, 1720, 2160),
    ("f_donor.png", "c_donor.png", 240, 130, 1720, 2220),
    ("f_my_requests.png", "c_my_requests.png", 240, 130, 1720, 1890),
    ("f_admin.png", "c_admin.png", 0, 0, 0, 1530),
]
for src, dst, x, y, w, h in CROPS:
    if os.path.exists(os.path.join(D, src)):
        crop(os.path.join(D, src), os.path.join(D, dst), x, y, w, h)
