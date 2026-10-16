# Blood Donation Matching System — Proje Bağlamı

Çukurova Üniversitesi, Bilgisayar Mühendisliği, **CEN317 Engineering Design** dersi projesi (proje no. 49). 4 kişilik ekip.

## Proje tanımı (hocanın verdiği)

Acil kan ihtiyacı olan hastalar ile uygun kan grubuna ve konuma sahip gönüllü bağışçıları eşleştiren platform.

**Zorunlu gereksinimler:**
1. Harita API'si kullanılarak acil talep konumu ile bağışçıların konumları arasındaki mesafenin hesaplanması
2. Kan grubu uyumluluk matrisine göre otomatik eşleştirme yapılması
3. Bildirim mekanizması kurulması

## Teslim tarihleri

- **Vize (interim) raporu: 9 Kasım 2026**
- 2–7 Kasım vize haftası, projeye dokunulmayacak. **Kod 1 Kasım akşamı dondurulur.**
- 8 Kasım: yalnızca rapor son kontrolü (format, içindekiler, kaynakça, PDF).
- Final sunumu: vizeden sonra (tarih henüz belli değil).

## Öncelik seviyeleri

| Öncelik | Anlamı |
| --- | --- |
| **P0** | Vizeye kadar (1 Kasım) mutlaka çalışmalı |
| **P1** | Vize hedefi; yetişmezse raporda "gelecek plan" bölümüne yazılır |
| **P2** | Final sunumuna kadar |

**Vize için başarı ölçütü:** Bağışçı kaydolur → talep oluşturulur → sistem uyumlu bağışçıları mesafeye göre sıralı listeler ve haritada gösterir.

## Teknoloji yığını

> **Açık karar:** Backend Node.js mi Python (FastAPI) mi? Varsayılan Node.js. Ekip Python seçerse aynı mimari FastAPI + SQLAlchemy ile kurulur.

| Katman | Seçim |
| --- | --- |
| Frontend | React + Vite, Tailwind CSS, React Router |
| Harita | Leaflet + OpenStreetMap (API anahtarı gerekmez), Nominatim (adres → koordinat) |
| Backend | Node.js + Express, REST API, JSON |
| Veritabanı | PostgreSQL + Prisma ORM |
| Kimlik doğrulama | JWT + bcrypt |
| Bildirim | E-posta: Nodemailer (Gmail SMTP) [P1] · Web push: Firebase Cloud Messaging [P2] |
| Gerçek zamanlı | Socket.IO [P2] |
| Test | Jest (özellikle eşleştirme algoritması) |
| Dağıtım | Docker Compose (yerel), Render veya Railway (demo) [P1] |

## Klasör yapısı (hedef)

```
blood-donation-matching/
├── CLAUDE.md
├── README.md
├── CONTRIBUTING.md            # branch / PR kuralları
├── .gitignore
├── docker-compose.yml         # PostgreSQL (+ ileride backend/frontend)
├── .github/
│   └── pull_request_template.md
├── docs/
│   ├── mimari_diyagrami.webp
│   └── report/                # vize raporu taslakları, ekran görüntüleri
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.js            # Adana çevresinde ≥30 sahte bağışçı
│   ├── src/
│   │   ├── app.js / server.js
│   │   ├── config/
│   │   ├── middleware/        # auth (JWT), rol kontrolü, hata yakalama
│   │   ├── routes/            # auth, donors, requests, matches, geo, admin
│   │   ├── controllers/
│   │   ├── services/
│   │   │   ├── matching/      # compatibility.js, haversine.js, matcher.js, scoring.js
│   │   │   └── notification/  # email.js, push.js
│   │   └── utils/
│   └── tests/                 # matching.test.js vb.
└── frontend/
    ├── package.json
    ├── .env.example
    └── src/
        ├── pages/             # Login, Register, DonorDashboard, CreateRequest, RequestDetail, Home, Admin
        ├── components/        # MapView, RequestForm, DonorList, AvailabilityToggle, ProtectedRoute
        ├── api/               # axios istemcisi
        └── context/           # AuthContext
```

## Mimari

4 katman: Kullanıcılar → React frontend → Express backend → Veri ve dış servisler.

Ana akış: Talep eden talep oluşturur → **Talep servisi** kaydeder ve **Eşleştirme motorunu** tetikler → motor uyumlu ve yakın bağışçıları `matches` tablosuna yazar → **Bildirim servisi** onlara haber verir → frontend sonucu haritada gösterir.

Kullanıcı rolleri: `donor` (bağışçı), `requester` (hastane veya hasta yakını), `admin`.

Backend modülleri: Auth [P0] · Bağışçı servisi [P0] · Talep servisi [P0] · Eşleştirme motoru [P0] · Bildirim servisi [P1/P2] · Admin/istatistik [P2]

Dış servisler: PostgreSQL [P0] · OSM + Nominatim [P0] · SMTP e-posta [P1] · Firebase FCM [P2]

## Veritabanı şeması

| Tablo | Alanlar | Öncelik |
| --- | --- | --- |
| `users` | id, name, email (unique), phone, password_hash, role (donor / requester / admin), created_at | P0 |
| `donors` | user_id (FK, unique), blood_type, gender, birth_date, latitude, longitude, is_available, last_donation_date, fcm_token | P0 (fcm_token P2) |
| `blood_requests` | id, requester_id (FK), patient_blood_type, units_needed, hospital_name, latitude, longitude, urgency (critical / high / normal), status (open / matching / fulfilled / cancelled / expired), created_at, expires_at | P0 |
| `matches` | id, request_id (FK), donor_id (FK), distance_km, score, status (notified / accepted / declined / expired / donated), notified_at, responded_at | P0 (yanıt alanları P1) |
| `notifications` | id, user_id (FK), match_id (FK), channel (email / push), status (sent / failed), sent_at | P1 |

- Kan grupları: `A+, A-, B+, B-, AB+, AB-, 0+, 0-` (kodda enum olarak; Prisma enum isimleri: `A_POS, A_NEG, ...`).
- İndeks: `donors(blood_type, is_available)`.
- Uyumluluk matrisi tablo değil, kodda sabit.

## Algoritmalar (eşleştirme hattı)

Sıra: kan grubu süzgeci → uygunluk süzgeci → mesafe → yarıçap → puanlama → kademeli bildirim.

### 1. Kan grubu uyumluluk matrisi [P0]
Alıcı (hasta) → verebilecek bağışçı grupları (eritrosit):

| Alıcı | Uyumlu bağışçılar |
| --- | --- |
| 0- | 0- |
| 0+ | 0-, 0+ |
| A- | 0-, A- |
| A+ | 0-, 0+, A-, A+ |
| B- | 0-, B- |
| B+ | 0-, 0+, B-, B+ |
| AB- | 0-, A-, B-, AB- |
| AB+ | hepsi |

`COMPATIBILITY` sabit nesnesi + `getCompatibleDonorTypes(recipientType)` fonksiyonu.

### 2. Uygunluk süzgeci
- [P0] `is_available = true`
- [P1] Son bağıştan beri erkekte ≥ 90 gün, kadında ≥ 120 gün; yaş 18–65.

### 3. Mesafe: Haversine [P0]
R = 6371 km.
`d = 2R · asin( sqrt( sin²(Δφ/2) + cos φ1 · cos φ2 · sin²(Δλ/2) ) )`
[P2] İstenirse gerçek yol mesafesi için OSRM.

### 4. Yarıçap genişletme [P0]
5 km ile başla. Bulunan bağışçı sayısı K = 3 × units_needed'dan azsa 10 → 25 → 50 km.

### 5. Puanlama
- [P0] Mesafeye göre artan sıralama.
- [P1] `skor = 0.60·(1 − d/Rmax) + 0.25·tam_grup + 0.15·yanit_orani`
  - `tam_grup` = bağışçı grubu alıcınınkiyle aynıysa 1 (0- gibi nadir kanı korur)
  - `yanit_orani` = bağışçının geçmişteki kabul oranı

### 6. Kademeli bildirim
- [P1] Tek dalga: en iyi K bağışçıya e-posta, `matches.status = notified`.
- [P2] Çok dalga: bekleme süresi critical 15 dk, high 30 dk, normal 60 dk; yeterli kabul yoksa sıradaki K kişi. Yeterli kabulde talep `fulfilled`, kalan eşleşmeler `expired`.

### Gizlilik kuralı [P1]
Bağışçının telefonu ve tam konumu, talebi kabul edene kadar talep edene gösterilmez; haritada ~500 m'ye yuvarlanmış konum gösterilir.

## API uç noktaları (`/api` altında; korumalı uçlar `Authorization: Bearer <JWT>`)

| Metot ve yol | İşlev | Rol | Öncelik |
| --- | --- | --- | --- |
| `POST /auth/register` | Kayıt | herkes | P0 |
| `POST /auth/login` | Giriş, JWT döner | herkes | P0 |
| `GET /auth/me` | Oturumdaki kullanıcı | giriş yapmış | P0 |
| `GET /donors/me`, `PUT /donors/me` | Bağışçı profili, kan grubu, konum | donor | P0 |
| `PATCH /donors/me/availability` | Müsaitlik anahtarı | donor | P0 |
| `POST /requests` | Talep oluşturur, eşleştirmeyi otomatik tetikler | requester | P0 |
| `GET /requests`, `GET /requests/:id` | Kendi talepleri, detay | requester | P0 |
| `GET /requests/:id/matches` | Eşleşen bağışçılar (mesafe, puan, durum) | requester | P0 |
| `PATCH /requests/:id/status` | Talebi kapat / iptal et | requester | P1 |
| `GET /donors/me/matches` | Bağışçıya gelen talepler | donor | P1 |
| `POST /matches/:id/accept`, `POST /matches/:id/decline` | Kabul / ret | donor | P1 |
| `GET /geo/geocode?q=` | Adres → koordinat (Nominatim vekili) | giriş yapmış | P1 |
| `GET /admin/users`, `GET /admin/requests` | Listeleme | admin | P2 |
| `DELETE /admin/requests/:id` | Sahte talebi kaldır | admin | P2 |
| `GET /admin/stats` | Kan grubuna göre bağışçı, aktif talep sayısı | admin | P2 |

Örnek `POST /requests` gövdesi:
```json
{ "patient_blood_type": "A+", "units_needed": 2, "hospital_name": "Balcalı Hastanesi",
  "latitude": 37.06, "longitude": 35.36, "urgency": "critical" }
```

## Frontend sayfaları

| Sayfa | İçerik | Öncelik |
| --- | --- | --- |
| Giriş / Kayıt | E-posta, şifre, rol; bağışçıysa kan grubu ve haritadan konum | P0 |
| Bağışçı paneli | Profil, müsaitlik anahtarı, son bağış tarihi (gelen talepler + kabul/ret P1) | P0 |
| Talep oluştur | Kan grubu, ünite, hastane, aciliyet, haritadan konum | P0 |
| Talep detayı | Harita: kırmızı işaret talep, mavi işaretler bağışçılar, yarıçap dairesi; altında mesafeye göre sıralı liste (canlı durum P2) | P0 |
| Ana sayfa | Tanıtım, "Bağışçı ol" / "Acil talep" butonları | P1 |
| Admin paneli | Kullanıcı/talep tabloları, istatistik grafikleri | P2 |

Mobil uyumlu (Tailwind kırılma noktaları).

## Ekip ve görev dağılımı

> **Açık bilgi:** Kişilerin isimleri, GitHub kullanıcı adları ve branch adları henüz yazılmadı. Aşağıdaki tabloyu doldurun.

| Kişi | Ad / GitHub | Branch | Alan |
| --- | --- | --- | --- |
| 1. Kişi | ? | ? | Backend çekirdeği ve veritabanı |
| 2. Kişi | ? | ? | Eşleştirme motoru (algoritmalar) |
| 3. Kişi | ? | ? | Frontend ve harita |
| 4. Kişi | ? | ? | Bildirim, entegrasyon, rapor koordinasyonu |

**1. Kişi: Backend çekirdeği ve veritabanı**
- [P0] Express iskeleti, `.env`, Prisma şeması (5 tablo), seed (Adana çevresinde ≥30 sahte bağışçı)
- [P0] Auth (kayıt, giriş, JWT, rol kontrolü), bağışçı ve talep CRUD uçları
- [P0] Talep oluşunca eşleştirme servisini çağırma
- [P1] Docker Compose, Render/Railway'de demo
- Rapor: 3. Materyaller (backend, DB), Ek: klasör yapısı

**2. Kişi: Eşleştirme motoru**
- [P0] Uyumluluk matrisi + `getCompatibleDonorTypes()`, Haversine, yarıçap genişletme, sıralama
- [P0] Jest testleri: 8 kan grubu, mesafe doğruluğu
- [P1] 90/120 gün + yaş süzgeci, ağırlıklı puanlama
- [P2] Kademeli bildirim zamanlayıcısı
- Rapor: 2. Literatür taraması, algoritma anlatımı ve formüller

**3. Kişi: Frontend ve harita**
- [P0] React + Vite + Tailwind, yönlendirme, Giriş/Kayıt, Bağışçı paneli, Talep oluştur
- [P0] Leaflet harita: konum seçme, işaretler, yarıçap dairesi; talep detayında sıralı liste
- [P1] Kabul/ret ekranı, ana sayfa · [P2] Admin paneli
- Rapor: 4. Mevcut durum ekran görüntüleri (şekil olarak)

**4. Kişi: Bildirim, entegrasyon, rapor**
- [P1] Nodemailer e-posta + `notifications` kaydı, kabul/ret uçları, talep durum güncellemesi
- [P0] Uçtan uca test: kayıt → talep → eşleşme → bildirim
- [P2] Firebase push, Socket.IO canlı durum
- [P0] Raporu birleştirme, özet, kaynakça (APA 7), içindekiler, format
- Rapor: Özet, 1. Giriş, 5. Gelecek planı, Teşekkür, Yazar katkıları

## Git çalışma düzeni

- `main` her zaman çalışan, korunan branch. **Doğrudan push yok**, yalnızca Pull Request ile birleştirme.
- Herkes kendi branch'inde çalışır (her kişiye bir uzun ömürlü branch).
- Çalışmaya başlamadan önce: `git checkout <branch> && git pull origin main` (main'deki güncellemeleri kendi branch'ine al).
- İş bitince: push → GitHub'da `<branch> → main` PR aç → en az 1 ekip arkadaşı inceler → merge.
- Commit mesajları kısa ve açıklayıcı: `feat: haversine mesafe fonksiyonu`, `fix: kayıt formu doğrulama`, `docs: rapor bölüm 3`.
- `.env` dosyaları asla commit edilmez; `.env.example` güncel tutulur.
- GitHub ayarları (repo sahibi yapar): Settings → Collaborators ile 3 kişiyi ekle; Settings → Branches → `main` için "Require a pull request before merging" (+ isteğe bağlı 1 onay).

## Takvim

| Tarih | Aşama | İçerik |
| --- | --- | --- |
| 16–19 Ekim | Kurulum | Teknoloji kararı, repo + branch'ler, DB şeması, literatür kaynakları (5–8) |
| 20–26 Ekim | Çekirdek (P0) | Auth, CRUD, uyumluluk matrisi, Haversine, harita; rapor 1–3 taslağı |
| 27 Ekim – 1 Kasım | Entegrasyon + rapor | Uçtan uca akış, e-posta bildirimi, ekran görüntüleri; rapor %95 |
| 2–7 Kasım | Vize haftası | Dokunulmaz |
| 8 Kasım | Son kontrol | Format, içindekiler, kaynakça, PDF; gerekiyorsa 5–6 slayt |
| 9 Kasım | Teslim | Vize raporu |

**1 Kasım kontrol listesi:**
- [ ] Bağışçı kaydı ve konum seçimi çalışıyor
- [ ] Talep oluşunca uyumlu bağışçılar mesafeye göre listeleniyor
- [ ] Harita talebi, bağışçıları ve yarıçapı gösteriyor
- [ ] Eşleştirme birim testleri geçiyor
- [ ] Ekran görüntüleri alındı, şekil olarak numaralandı
- [ ] Rapor bölümleri 1–5 yazıldı, kaynakça APA 7
- [ ] Kod GitHub'da, eklere konacak kod parçaları seçildi

## Vize raporu şablonu (CEN317 Interim Report, İngilizce)

Bölümler: Kapak (proje adı, 4 öğrencinin numara ve adı; şablonda 3 satır var, 1 ekle; tarih "MARCH 2026" yazıyor, güncelle) · Abstract (≤500 kelime, ≤5 anahtar kelime) · Contents · Abbreviations · List of Tables / Figures · 1. Project Introduction · 2. Relevant Studies and Literature Review · 3. Project Materials · 4. Current State of the Project · 5. Future Improvements · Acknowledgements · References (APA 7, alfabetik, asılı girinti 1,25 cm) · About the Authors and Author Contributions (kişi başına ayrı paragraf) · Appendices (A: kaynak kod, B: ek şekiller, C: klasör yapısı).

Biçim kuralları:
- Şekil ve tabloların önünde ve arkasında birer boş satır.
- Ekran görüntüleri "Figure" olarak eklenir.
- Kod rapora düz yapıştırılmaz: renklendirilmiş halde, kenarlıksız tek hücreli tabloya konur, dosya adı üstüne yazılır; sığmazsa birden çok tablo.

## İlgili kaynaklar

- Planlama dokümanı (Claude Docs): https://claude.ai/code/artifact/5efa3cd4-3d7c-42ba-9a54-cca9bb0de964
- Mimari diyagramı: `docs/mimari_diyagrami.webp`
