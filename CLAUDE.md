# Blood Donation Matching System — Proje Bağlamı

Çukurova Üniversitesi, Bilgisayar Mühendisliği, **CEN317 Engineering Design** dersi projesi (proje no. 49). 4 kişilik ekip.

## Proje tanımı (hocanın verdiği)

Acil kan ihtiyacı olan hastalar ile uygun kan grubuna ve konuma sahip gönüllü bağışçıları eşleştiren platform.

**Zorunlu gereksinimler:**
1. Harita API'si kullanılarak acil talep konumu ile bağışçıların konumları arasındaki mesafenin hesaplanması
2. Kan grubu uyumluluk matrisine göre otomatik eşleştirme yapılması
3. Bildirim mekanizması kurulması

## Teslim tarihleri

- **Vize (interim) raporu: 15 Kasım 2026'da teslim edildi.**
- **Kod 25 Ekim akşamı dondurulur** (25 Ekim kararı; önceden 1 Kasım). 26 Ekim'den itibaren yalnızca rapor; kodda sadece rapor için zorunlu hata düzeltmesi.
- 2–7 Kasım vize haftası, projeye dokunulmayacak.
- 8 Kasım: yalnızca rapor son kontrolü (format, içindekiler, kaynakça, PDF).
- **Final görevleri:** ilk yapılacaklar **22 Kasım 2026, 23.59**; bütün final issue'ları **6 Aralık 2026, 23.59**'a kadar bitmiş ve `main`'e birleşmiş.
- Final sunumu: vizeden sonra (tarih henüz belli değil).

## Öncelik seviyeleri

| Öncelik | Anlamı |
| --- | --- |
| **P0** | Vizeye kadar (kod dondurma: 25 Ekim) mutlaka çalışmalı |
| **P1** | Vize hedefi; yetişmezse raporda "gelecek plan" bölümüne yazılır |
| **P2** | Final sunumuna kadar |

**Vize için başarı ölçütü:** Bağışçı kaydolur → talep oluşturulur → sistem uyumlu bağışçıları mesafeye göre sıralı listeler ve haritada gösterir.

## Teknoloji yığını

Ekipçe 17 Ekim 2026'da kararlaştırıldı. Gerekçeler ve alternatifler: [docs/TEKNOLOJI.md](docs/TEKNOLOJI.md)

Ölçütler: sektör standardı, yapay zekâ ile uyum, hataların erken yakalanması, Windows'ta sorunsuz kurulum. Kod yapay zekâ desteğiyle yazılır.

| Katman | Seçim |
| --- | --- |
| Dil | **TypeScript** (backend ve frontend) |
| Çalışma ortamı | Node.js 24 LTS, npm |
| Repo düzeni | npm workspaces: `backend/`, `frontend/`, `shared/` (ortak Zod şemaları ve sabitler) |
| Backend | Express, REST API, JSON |
| Frontend | React + Vite, React Router (**kütüphane modu**, framework modu değil) |
| Görünüm | Tailwind CSS + shadcn/ui |
| Form ve doğrulama | Zod (frontend ve backend ortak) + React Hook Form |
| API istekleri | Axios + TanStack Query |
| Harita | Leaflet + OpenStreetMap (react-leaflet), API anahtarı gerekmez |
| Mesafe | Haversine süzgeci [P0]; en yakın 5 aday için OSRM yol mesafesi, Haversine yedekli [P0, 25 Ekim'de vizeye alındı]; kabul eden bağışçı için OSRM yol rotası (H5) [P2] |
| Veritabanı | PostgreSQL (herkes kendi Docker'ında; Docker sorun çıkarırsa kişisel ücretsiz Neon). **Ortak tek veritabanı kullanılmaz.** |
| ORM | Prisma |
| Kimlik doğrulama | JWT + **bcryptjs** (native `bcrypt` değil, Windows'ta kurulum hatası verir) |
| E-posta | Nodemailer + Gmail SMTP (uygulama şifresi); geliştirmede Ethereal [P0] |
| Test | Vitest |
| Kod düzeni | ESLint + Prettier |
| Kod içi adlar | İngilizce (commit mesajları ve yorumlar Türkçe olabilir) |
| Web push | ~~Firebase Cloud Messaging~~ yapılmayacak (15 Kasım kararı; bildirim e-postayla) |
| Gerçek zamanlı | Socket.IO: final kapsamında değil, final raporunda gelecek planı |
| Dağıtım | Docker Compose (yerel), Render (demo; 18 Aralık 2026'da yayına alındı, https://blood-donation-match.onrender.com) [P2] |

### Sürüm kuralı

Prisma, Tailwind, ESLint ve Zod'un son ana sürümlerinde ayar dosyaları ve kurulum değişti. Yapay zekâ eski sürüme göre kod yazabilir.
- Sürümler `package.json` içinde tam sabitlenir; kökte `.npmrc` ile `save-exact=true`.
- Kurulumdan sonra kullanılan ana sürümler aşağıdaki tabloya yazılır.
- Kurulum ya da ayar hatasında, ilgili paketin **bu sürümünün** resmi dokümanına bakılır.

Aşağıdaki sürümler 18 Ekim 2026'da ana bilgisayarda (Windows 11, Node 24.20.0) **birlikte kurulup denendi**: bağımlılık çakışması yok; Express + Zod (shared) + bcryptjs + jsonwebtoken + Nodemailer + Prisma/PostgreSQL çalıştı, `tsc` hatasız, Vitest geçti, Vite build ve shadcn/ui bileşeni derlendi, ESLint temiz. Kurulumda **tam olarak bu sürümler** kullanılır.

| Katman | Paket | Sürüm |
| --- | --- | --- |
| Çalışma ortamı | Node.js / npm | 24.20.0 (LTS) / 11.19.0 |
| Dil | typescript | **6.0.3** (7.x değil, aşağıya bak) |
| | @types/node | 24.19.2 (Node 24 ile eşleşir) |
| | tsx | 4.23.15 |
| Backend | express / @types/express | 5.3.0 / 5.0.6 |
| | cors / @types/cors | 2.8.6 / 2.8.19 |
| | zod | 4.6.7 |
| | bcryptjs | 3.0.3 |
| | jsonwebtoken / @types/jsonwebtoken | 9.0.3 / 9.0.10 |
| | nodemailer / @types/nodemailer | 10.1.4 / 8.0.2 |
| | dotenv | 18.0.8 |
| Veritabanı | prisma / @prisma/client / @prisma/adapter-pg | **7.10.1** (8.0 RC değil) |
| | pg | 8.23.1 |
| | PostgreSQL (Docker imajı) | postgres:16 (16.15) |
| Frontend | react / react-dom | 19.3.1 |
| | @types/react / @types/react-dom | 19.3.0 |
| | vite / @vitejs/plugin-react | 8.3.4 / 6.1.2 |
| | react-router | 8.4.0 |
| | @tanstack/react-query | 5.104.4 |
| | axios | 1.20.0 |
| | react-hook-form / @hookform/resolvers | 7.90.0 / 5.9.2 |
| | leaflet / react-leaflet / @types/leaflet | 1.9.4 / 5.0.0 / 1.9.22 |
| | tailwindcss / @tailwindcss/vite | 4.3.3 |
| | shadcn (CLI) | 4.22.0 |
| | i18next | 27.2.10 |
| | react-i18next | 18.0.3 |
| Test | vitest | 5.0.5 |
| Kod düzeni | eslint / @eslint/js | 10.13.0 / 10.0.1 |
| | typescript-eslint | 8.71.2 |
| | eslint-plugin-react-hooks / eslint-plugin-react-refresh | 7.1.1 / 0.5.7 |
| | prettier | 3.9.10 |
| Yardımcı | concurrently / globals / @types/pg | 10.0.6 / 17.13.0 / 8.20.0 |

**Denemede çıkan ve uyulması gereken noktalar:**
- **TypeScript 7 kullanılmaz.** npm'de `latest` artık 7.x, ama typescript-eslint yalnızca `<6.1` destekliyor. `typescript@6.0.3` sabit.
- **Prisma 8 RC kullanılmaz.** `latest` etiketi 8.0 sürüm adayını gösteriyor; `prisma@7.10.1` sabit.
- **Prisma 7 kurulumu eskisinden farklı:** bağlantı adresi `schema.prisma` içinde değil `backend/prisma.config.ts` içinde (`defineConfig`, `env("DATABASE_URL")`); generator `provider = "prisma-client"` ve bir `output` klasörü ister; istemci `@prisma/adapter-pg` ile oluşturulur: `new PrismaClient({ adapter: new PrismaPg({ connectionString }) })`. `prisma db push` ve `prisma generate` ayrı çalıştırılır.
- **tsconfig'de `baseUrl` kullanılmaz** (TypeScript 6'da kaldırıldı, hata verir). `@/*` takma adı için sadece `"paths": { "@/*": ["./src/*"] }` yazılır.
- **shadcn/ui** varsayılan "base-nova" stilini kurar: bileşenler Radix yerine **Base UI** (`@base-ui/react`) kullanır ve `cn` yardımcı fonksiyonu shadcn'in kendi `cn` paketinden gelir. İkisi de beklenen durum.
- `npm ls` çıktısında `ajv` için "invalid" uyarısı görünür: @hookform/resolvers'ın **isteğe bağlı** bir eşleşmesi, kullanmıyoruz, zararsız.

## Klasör yapısı (hedef)

```
blood-donation-matching/
├── CLAUDE.md
├── README.md
├── CONTRIBUTING.md            # branch / PR kuralları
├── .gitignore
├── docker-compose.yml         # PostgreSQL (+ ileride backend/frontend)
├── .vscode/
│   └── extensions.json        # önerilen eklentiler (VS Code ve Antigravity)
├── .github/
│   └── pull_request_template.md
├── docs/
│   ├── mimari_diyagrami.webp
│   └── report/                # vize raporu taslakları, ekran görüntüleri
├── package.json               # npm workspaces kökü
├── .npmrc                     # save-exact=true
├── shared/                    # ortak Zod şemaları, kan grubu sabiti, tipler
│   └── src/
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts            # Adana çevresinde 20 sahte bağışçı
│   ├── src/
│   │   ├── app.ts / server.ts
│   │   ├── config/
│   │   ├── middleware/        # auth (JWT), rol kontrolü, hata yakalama
│   │   ├── routes/            # auth, donors, requests, matches, admin
│   │   ├── controllers/
│   │   ├── services/
│   │   │   ├── matching/      # compatibility.ts, haversine.ts, osrm.ts, matcher.ts, scoring.ts
│   │   │   └── notification/  # email.ts
│   │   └── utils/
│   └── tests/                 # matching.test.ts vb.
└── frontend/
    ├── package.json
    ├── .env.example
    └── src/
        ├── pages/             # Login, Register, DonorDashboard, CreateRequest, RequestDetail, Home, Admin
        ├── components/        # MapView, RequestForm, DonorList, AvailabilityToggle, ProtectedRoute
        ├── api/               # axios istemcisi, TanStack Query hook'ları
        └── context/           # AuthContext
```

### Kod düzeni kuralları (B1 iskeleti)

- **Paketler:** kök `package.json` npm workspaces; paket adları `@bdm/shared`, `@bdm/backend` (frontend gelince `@bdm/frontend`). Bağımlılık eklerken `npm i -w @bdm/backend <paket>@<sürüm>`; kök `.npmrc` sürümü tam sabitler.
- **Frontend'i bağlamak (F1, Deniz):** kök `package.json` içinde `workspaces` listesine `"frontend"` ve `scripts` içine `"dev:web": "npm run dev -w @bdm/frontend"` eklenir. `npm run dev`, `dev:` ile başlayan bütün betikleri birlikte başlatır.
- **`shared/` derlenmez:** TypeScript kaynağı doğrudan kullanılır (`exports: ./src/index.ts`). İçe aktarma: `import { createRequestSchema, type MatchDto } from "@bdm/shared"`. Paket içindeki göreli importlar `.ts` uzantılıdır (`./enums.ts`).
- **Backend `tsx` ile çalışır**, derleme adımı yok. Giriş noktası `backend/src/server.ts`, uygulama `backend/src/app.ts` (`createApp`, testler de bunu kullanır). Ortam değişkenleri `backend/src/config/env.ts` içinde Zod ile doğrulanır.
- **Yeni uç nokta eklemek:** `backend/src/routes/` altında bir `Router` yaz, `routes/index.ts` içinde `apiRouter.use(...)` ile bağla. Gövdeyi `validateBody(şema)` ile doğrula (hatalıysa otomatik 400). Beklenen hatalar için `throw new HttpError(404, "NOT_FOUND", "Türkçe mesaj")`; ortak hata biçimine `middleware/error-handler.ts` çevirir. Express 5, async handler'lardaki hataları kendisi yakalar.
- **Veritabanı (B2):** Şema `backend/prisma/schema.prisma`, migration'lar `backend/prisma/migrations/`. İstemci `npm install` sonrası kendiliğinden üretilir (`postinstall`) ve `backend/src/generated/prisma/` altına yazılır (git'e girmez). Kodda tek istemci kullanılır: `import { prisma } from "../lib/prisma.ts"`. Tablo/sütun adları snake_case (`@map`), koddaki adlar camelCase. Bağışçının birincil anahtarı `userId`'dir (`donor.id` = `user.id`). Enum'lar `shared/` ile aynı olmak zorunda; `backend/tests/schema.test.ts` bunu denetler.
- **Şema değiştirmek:** `schema.prisma` düzenlenir → `npm run db:migrate -w @bdm/backend -- --name kisa-aciklama` (yeni migration oluşturur ve uygular) → migration klasörü commit edilir. Diğerleri `git pull` sonrası `npm run db:setup` çalıştırır. Prisma 7'de `migrate dev` istemciyi üretmez; gerekirse `npm run db:generate -w @bdm/backend`.
- **PR öncesi:** `npm run typecheck`, `npm run lint`, `npm test` hatasız; `npm run format` çalıştırılmış olmalı.

## Mimari

4 katman: Kullanıcılar → React frontend → Express backend → Veri ve dış servisler.

Ana akış: Talep eden talep oluşturur → **Talep servisi** kaydeder ve **Eşleştirme motorunu** tetikler → motor uyumlu ve yakın bağışçıları `matches` tablosuna yazar → **Bildirim servisi** onlara haber verir → frontend sonucu haritada gösterir.

Kullanıcı rolleri: `donor` (bağışçı), `requester` (hastane veya hasta yakını), `admin`.

Backend modülleri: Auth [P0] · Bağışçı servisi [P0] · Talep servisi [P0] · Eşleştirme motoru [P0] · Bildirim servisi [P0/P2] · Admin/istatistik [P2]

Dış servisler: PostgreSQL [P0] · OSM [P0] · OSRM [P0] · SMTP e-posta [P0] · ~~Firebase FCM~~ (yapılmayacak)

## Veritabanı şeması

| Tablo | Alanlar | Öncelik |
| --- | --- | --- |
| `users` | id, name, email (unique), phone, password_hash, role (donor / requester / admin), created_at | P0 |
| `donors` | user_id (FK, unique), blood_type, gender (male / female, isteğe bağlı), birth_date, latitude, longitude, is_available (varsayılan true), last_donation_date, fcm_token | P0 (fcm_token P2) |
| `blood_requests` | id, requester_id (FK), patient_blood_type, units_needed, hospital_name, latitude, longitude, urgency (critical / high / normal), status (open / fulfilled / cancelled / expired), search_radius_km, created_at, expires_at (+48 sa) | P0 |
| `matches` | id, request_id (FK), donor_id (FK), rank, distance_km, road_distance_km, road_duration_min, distance_source (osrm / haversine), score, status (pending / notified / accepted / declined / expired / donated; varsayılan pending, e-posta gidince notified), notified_at, responded_at | P0 (yanıt alanları P2) |
| `notifications` | id, user_id (FK), match_id (FK), channel (email / push), status (sent / failed), sent_at | P1 |

- Kimlikler (id) **cuid** metinleridir (`@default(cuid())`).
- Kan grupları kodda ve API'de `A_POS, A_NEG, B_POS, B_NEG, AB_POS, AB_NEG, O_POS, O_NEG` (uluslararası O harfi); ekranda `shared/` içindeki etiketle "A Rh+", "0 Rh−" gibi gösterilir.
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

### 3. Mesafe: Haversine [P0] + OSRM [P0, 25 Ekim'de vizeye alındı]
R = 6371 km.
`d = 2R · asin( sqrt( sin²(Δφ/2) + cos φ1 · cos φ2 · sin²(Δλ/2) ) )`
Haversine ile süzülen adaylardan en yakın 5 kişi için OSRM'in "table" servisinden tek istekte gerçek yol mesafesi ve süresi alınır (`backend/src/services/matching/osrm.ts`, adres `OSRM_URL`, varsayılan OSRM'in herkese açık sunucusu). Bu 5 kişi kendi içinde yol mesafesine göre yeniden sıralanır. OSRM 3 sn içinde cevap vermezse ya da hata verirse Haversine değeri kullanılır. Bu adım "harita API'si ile mesafe" zorunlu gereksinimini karşılar. Testler OSRM'e istek atmaz (mock).

### 4. Yarıçap genişletme [P0]
5 km ile başla. Bulunan bağışçı sayısı K = 3 × units_needed'dan azsa 10 → 25 → 50 km.

### 5. Puanlama
- [P0] Mesafeye göre artan sıralama.
- [P1] `skor = 0.60·(1 − d/Rmax) + 0.25·tam_grup + 0.15·yanit_orani`
  - `tam_grup` = bağışçı grubu alıcınınkiyle aynıysa 1 (0- gibi nadir kanı korur)
  - `yanit_orani` = bağışçının geçmişteki kabul oranı

### 6. Kademeli bildirim
- [P0, 25 Ekim'de vizeye alındı] Tek dalga: talep oluşunca en iyi K bağışçıya e-posta (`backend/src/services/notification.ts`); eşleşmeler `pending` doğar, e-postası başarıyla gidenlerde `matches.status = notified` ve `notifiedAt` dolar (B15), her gönderim `notifications` tablosuna `sent` / `failed` yazılır. E-posta hatası talebi bozmaz. Geliştirmede Ethereal deneme kutusu.
- [Final kapsamında değil, gelecek planı] Çok dalga: bekleme süresi critical 15 dk, high 30 dk, normal 60 dk; yeterli kabul yoksa sıradaki K kişi. Final raporunda "5. Conclusions" bölümünde anlatılır.
- [P2] Kabul / ret (N4+N5): e-postadaki imzalı linkle bağışçı yanıt verir; ünite kadar bağış yapılınca (M8) talep `fulfilled`, yanıtsız eşleşmeler `expired`.

### Gizlilik kuralı [P1]
Bağışçının telefonu ve tam konumu, talebi kabul edene kadar talep edene gösterilmez; haritada ~500 m'ye yuvarlanmış konum gösterilir.

## API uç noktaları

**Sözleşme: [docs/API.md](docs/API.md)** (istek/yanıt örnekleri, hata biçimi, kurallar). 19 Ekim 2026'da donduruldu; kod bu belgeye uyar.

Temel kararlar: JSON alanları **camelCase**; kan grubu `A_POS … O_NEG` (ekranda "0 Rh−" gibi Türkçe etiket); id'ler **cuid**; kayıt tek uçtan, rol seçimli (`role: "donor"` ise `donor` nesnesi zorunlu) ve kayıt sonrası token döner; JWT 7 gün, `Authorization: Bearer`; hata gövdesi `{ error: { code, message, details? } }`, mesajlar Türkçe; başkasının talebi `404` döner.

| Metot ve yol | İşlev | Rol | Öncelik |
| --- | --- | --- | --- |
| `GET /api/health` | Sunucu ayakta mı | herkes | P0 |
| `POST /api/auth/register` | Kayıt, token döner | herkes | P0 |
| `POST /api/auth/login` | Giriş, token döner | herkes | P2 (vizede giriş yok) |
| `GET /api/auth/me` | Oturumdaki kullanıcı | giriş yapmış | P2 |
| `POST /api/requests` | Talep oluşturur, eşleştirir, e-posta gönderir | requester | P0 |
| `GET /api/requests/:id` | Talep detayı | requester (sahibi) | P0 |
| `GET /api/requests/:id/matches` | Eşleşen bağışçılar, sıralı | requester (sahibi) | P0 |
| `GET /api/requests`, `PATCH /api/requests/:id/status` | Taleplerim, kapat/iptal | requester | P2 |
| `GET`/`PUT /api/donors/me`, `PATCH /api/donors/me/availability`, `GET /api/donors/me/matches` | Bağışçı profili ve gelen talepler | donor | P2 |
| `GET /api/matches/respond?token=&answer=` | E-postadan kabul / ret | token ile | P2 (yetişirse vize) |
| `/api/admin/*` | Yönetim | admin | P2 |

## Frontend sayfaları

| Sayfa | İçerik | Öncelik |
| --- | --- | --- |
| Giriş / Kayıt | Ad, e-posta, şifre, rol; bağışçıysa kan grubu ve haritadan konum (tek istek: `POST /api/auth/register`) | P0 |
| Bağışçı paneli | Profil, müsaitlik anahtarı, son bağış tarihi, gelen talepler, kabul/ret | P2 |
| Talep oluştur | Kan grubu, ünite, hastane, aciliyet, haritadan konum | P0 |
| Talep detayı | Harita: kırmızı işaret talep, mavi işaretler bağışçılar, yarıçap dairesi; altında mesafeye göre sıralı liste (canlı durum P2) | P0 |
| Ana sayfa | Tanıtım, "Bağışçı ol" / "Acil talep" butonları | P1 |
| Admin paneli | Kullanıcı/talep tabloları, istatistik grafikleri | P2 |

Mobil uyum (Tailwind kırılma noktaları) finalde tamamlandı (F8).

## Ekip ve görev dağılımı

Ayrıntılı görev listesi, saatler, bağımlılıklar ve finale kalanlar: **[docs/GOREV_DAGILIMI.md](docs/GOREV_DAGILIMI.md)**. Görev kodları (B1, F4, M3…) o dosyadakilerdir.

| Kişi | GitHub | Branch | Alan |
| --- | --- | --- | --- |
| Ömer | OmerYurekli05 | `omer` | Koordinasyon, PR incelemeleri, git düzeni ve final raporu; vizede backend ve veritabanı, finalde CI, Docker, yayına alma ve admin paneli |
| Deniz | denizsevdi | `deniz` | Frontend (vizede iskelet, kayıt, talep oluştur, talep detayı; finalde giriş, bağışçı paneli, taleplerim, mobil uyum, harita cilası) |
| Eda | edabassbayan | `eda` | Eşleştirme motoru ve harita (matris, Haversine, OSRM); finalde uygunluk ve puanlama, yol rotası, mesafe deneyi ve talep servisi (sahiplik, durum, gizlilik, süre dolumu) |
| Barış | barisay0 | `baris` | Bildirim (vizede testler, yarıçap genişletme, e-posta servisi; finalde kabul/ret, talep edene bildirim, bağış yapıldı, bağışçı paneli) |

**Final görevleri (12 Aralık durumu):** "Final sunumu" kilometre taşındaki 31 issue tamamlandı ve değişiklikleri 6 Aralık 2026'da `main`'e birleşti. Açık issue veya PR yok. C1: CI 12 Aralık 2026'da açıldı; her PR'da ve `main`'e her push'ta çalışır. Yalnızca X3 yayını kaldı: 18 Aralık 2026'da yayına alınıyor; adres https://blood-donation-match.onrender.com. Ömer (20,5 sa): koordinasyon, PR incelemeleri, git, final raporu; kodda C1, D1, X3, admin (B13 + F11), R1 ve son kontrol T3. Deniz (18,2 sa): frontend sayfaları ve harita cilası. Eda (17,5 sa): eşleştirme (X2, M7), yol rotası (H5), mesafe deneyi (M9) ve talep servisi (B10, B11, B12, B17). Barış (19,4 sa): kabul/ret (N4+N5), talep edene bildirim (N8), bağış yapıldı (M8), bağışçı paneli (B5, F9), F14, N2, B18, B16. Çok dalgalı bildirim ve Socket.IO final raporunda "5. Conclusions" bölümünde gelecek planı olarak anlatılır. Ayrıntı, aşamalar ve son tarihler: [docs/GOREV_DAGILIMI.md](docs/GOREV_DAGILIMI.md#final-görevleri-15-kasım).

Vize kapsamı kararları (19 Ekim; 25 Ekim'de güncellendi): vizede projenin tamamı yerine somut ve çalışan bir parça gösterilecek.
- **25 Ekim akşamı kod dondurulur** (önceden 1 Kasım). Vize yalnızca rapor; 26 Ekim – 8 Kasım rapora ayrıldı.
- Vizede: bağışçı kaydı (haritadan konum), talep oluşturma formu, uyumluluk matrisi + Haversine + yarıçap genişletme ile eşleştirme, en yakın 5 aday için OSRM yol mesafesi (M5), eşleşenlere otomatik e-posta (N3, Ethereal), talep sayfasında sonuç haritası (H2) ve mesafeye göre sıralı liste, eşleştirme testleri.
- 25 Ekim kararı: hocanın üç zorunlu gereksinimini raporda tam göstermek için M5 (Eda) ve N3 (Barış) finalden vizeye alındı; F6 Barış'tan Deniz'e, uçtan uca demo ve ekran görüntüleri (T2) Ömer'e geçti.
- **Vizede yok, finale kaldı:** giriş/JWT/rol kontrolü (talep uçları vizede girişsiz, talepler "demo talep eden" hesabına yazılır), e-postadan kabul/ret, gerçek SMTP, bağışçı paneli, taleplerim, mobil uyum.
- Seed verisi 20 bağışçı + 1 demo talep eden hesabı.
- Rapor yazımı iş yükü hesabına dahil değil; herkes kendi alanını yazar.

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
| 20–25 Ekim | Vize işleri | Bütün vize görevleri; **25 Ekim akşamı herkesin işi PR'da ve kod dondurulur** |
| 26 Ekim – 1 Kasım | Rapor | Ekran görüntüleri, rapor bölümleri; rapor %95 |
| 2–7 Kasım | Vize haftası | Dokunulmaz |
| 8 Kasım | Son kontrol | Format, içindekiler, kaynakça, PDF; gerekiyorsa 5–6 slayt |
| 15 Kasım | Teslim | Vize raporu teslim edildi |
| 15 Kasım | Final planı | Final görevleri issue olarak dağıtıldı (21 Kasım'da son hali) |
| 22 Kasım 23.59 | Aşama 1 | İlk yapılacaklar: C1, F3, B10, B17, B5 |
| 26 Kasım 23.59 | Aşama 2 | N4+N5, D1, F12, F13, F15, H4, B11, B12, B18, B16 |
| 30 Kasım 23.59 | Aşama 3 | B13, F5, F10, X2, M7, N8, M8, F14 |
| 3 Aralık 23.59 | Aşama 4 | F11, X3, F8, H5, M9, F9, N2 |
| 6 Aralık 23.59 | Final kodu | R1, T3; bütün final issue'ları bitmiş ve birleşmiş, kod dondurulur |
| 12 Aralık | CI | C1: CI açıldı |
| 18 Aralık | Yayın | X3: Render'da yayına alındı (https://blood-donation-match.onrender.com) |

**25 Ekim (kod dondurma) kontrol listesi:**
- [x] Bağışçı kaydı ve konum seçimi çalışıyor
- [x] Talep oluşunca uyumlu bağışçılar mesafeye göre listeleniyor
- [x] Talep oluşturma formu çalışıyor (F6)
- [x] En yakın 5 aday için OSRM yol mesafesi geliyor (M5)
- [x] Eşleşen bağışçılara otomatik e-posta gidiyor (N3)
- [x] Eşleştirme birim testleri geçiyor

**Rapor kontrol listesi (8 Kasım):**
- [x] Ekran görüntüleri alındı, şekil olarak numaralandı
- [x] Rapor bölümleri 1–5 yazıldı, kaynakça APA 7
- [x] Kod GitHub'da, eklere konacak kod parçaları seçildi

## Vize raporu şablonu (CEN317 Interim Report, İngilizce)

Bölümler: Kapak (proje adı, 4 öğrencinin numara ve adı; şablonda 3 satır var, 1 ekle; tarih "MARCH 2026" yazıyor, güncelle) · Abstract (≤500 kelime, ≤5 anahtar kelime) · Contents · Abbreviations · List of Tables / Figures · 1. Project Introduction · 2. Relevant Studies and Literature Review · 3. Project Materials · 4. Current State of the Project · 5. Future Improvements · Acknowledgements · References (APA 7, alfabetik, asılı girinti 1,25 cm) · About the Authors and Author Contributions (kişi başına ayrı paragraf) · Appendices (A: kaynak kod, B: ek şekiller, C: klasör yapısı).

Biçim kuralları:
- Şekil ve tabloların önünde ve arkasında birer boş satır.
- Ekran görüntüleri "Figure" olarak eklenir.
- Kod rapora düz yapıştırılmaz: renklendirilmiş halde, kenarlıksız tek hücreli tabloya konur, dosya adı üstüne yazılır; sığmazsa birden çok tablo.

## İlgili kaynaklar

- Planlama dokümanı (Claude Docs): https://claude.ai/code/artifact/5efa3cd4-3d7c-42ba-9a54-cca9bb0de964
- Mimari diyagramı: `docs/mimari_diyagrami.webp`
- Final raporu: kaynak `docs/report/CEN317_Final_Report_49_taslak.md`, üretim `python docs/report/_araclar/build_final.py` (`.docx` + `.pdf`). Düzeltmeler yalnızca `.md`'de yapılır; bekleyen yerler taslağın sonundaki "BEKLEYENLER" listesinde.
