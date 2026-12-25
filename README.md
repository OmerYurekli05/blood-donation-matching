# Blood Donation Matching System

![CI](https://github.com/OmerYurekli05/blood-donation-matching/actions/workflows/ci.yml/badge.svg)

A web app that matches urgent blood requests with compatible volunteer donors nearby and notifies them by e-mail.

Final project for **CEN317 Engineering Design**, Computer Engineering, Çukurova University (Team 49). **Status:** completed and presented in December 2026.

[Live demo](https://blood-donation-match.onrender.com) · [API](docs/API.md) · [All documents](docs/README.md) · [Türkçe](#türkçe)

![Result map](docs/gorseller/sonuc-haritasi.png)

## Live demo

[blood-donation-match.onrender.com](https://blood-donation-match.onrender.com) runs on a free plan. It sleeps when idle, so the first load can take about a minute. E-mails are written to the server log instead of being sent. The free database expires in January 2027, so the demo may be offline after that; you can always run the project locally.

Please do not enter real personal data. All demo data is synthetic. Shared password: `Demo.Sifre1`.

| Role | E-mail |
| --- | --- |
| Requester | `demo.talep@seed.test` |
| Donor | `ayse.yilmaz@seed.test` |

## Screenshots

| Home page | New request |
| --- | --- |
| ![Home page](docs/gorseller/ana-sayfa.png) | ![New request form](docs/gorseller/talep-olustur.png) |

| Ranked donors | Admin panel |
| --- | --- |
| ![Ranked donors](docs/gorseller/eslesen-bagiscilar.png) | ![Admin panel](docs/gorseller/yonetim-paneli.png) |

## How it works

1. A requester enters the blood type, number of units, urgency and hospital location.
2. The system finds compatible, eligible donors and widens the search radius (5 → 10 → 25 → 50 km) until there are enough candidates.
3. Donors are ranked by distance, exact blood type and past response rate. The top five use real road distance from OSRM.
4. The best donors get an e-mail and accept or decline from a signed link or their dashboard.
5. After a donor accepts, the requester sees the phone number, exact location and road route.

## Features

- Automatic matching based on blood group compatibility, donation eligibility and weighted scores.
- Haversine distance filtering, OSRM road distances and a search radius that expands from 5 to 50 km.
- Interactive maps with a road route from an accepted donor to the hospital.
- E-mail notifications, donor accept/decline actions and updates for requesters.
- Donor, requester and admin roles, JWT login, privacy until acceptance, and an admin panel with statistics.
- Turkish and English interface.

## Tech stack

TypeScript, Node.js 24, Express 5, PostgreSQL 16 + Prisma 7, React 19 + Vite, Tailwind CSS + shadcn/ui, Leaflet + OpenStreetMap, OSRM, Nodemailer, i18next, Vitest, GitHub Actions, Docker Compose, Render.

## Quick start

With Docker Desktop running, start the system from the project folder:

```bash
git clone https://github.com/OmerYurekli05/blood-donation-matching.git
cd blood-donation-matching
docker compose up -d --build
docker compose run --rm api npm run db:seed -w @bdm/backend
```

Open http://localhost:5173. The last command loads the demo accounts above and an admin account (`admin@seed.test`, same password). No `.env` file is needed. E-mail previews appear in `docker compose logs api`.

See [the full setup guide](docs/KURULUM.md) (in Turkish) for local development.

## Tests

490 automated tests in 43 files. CI runs type checks, linting, tests and the frontend build on every pull request.

```bash
npm test
```

## Team

| Name | GitHub | Area |
| --- | --- | --- |
| Ömer Yürekli | [@OmerYurekli05](https://github.com/OmerYurekli05) | Coordination, backend and database, CI, Docker, deployment, admin panel |
| Eda Nur Başbayan | [@edabassbayan](https://github.com/edabassbayan) | Matching engine, maps and distance (compatibility matrix, Haversine, OSRM, scoring, road route, distance experiment), request service |
| Barış Ay | [@barisay0](https://github.com/barisay0) | Notifications (e-mail service, accept/decline, requester notifications, donations), donor dashboard endpoints |
| Deniz Sevdi | [@denizsevdi](https://github.com/denizsevdi) | Frontend (React UI, pages, map polish, mobile layout, Turkish/English interface) |

## License

[MIT License](LICENSE).

---

## Türkçe

Acil kan ihtiyacı olan hastaları, uygun kan grubuna ve konuma sahip gönüllü bağışçılarla eşleştiren platform.
Çukurova Üniversitesi · Bilgisayar Mühendisliği · CEN317 Engineering Design (proje no. 49).

![Sistem mimarisi](docs/mimari_diyagrami.webp)

> **Durum:** Proje tamamlandı; final raporu 18 Aralık, sunum 25 Aralık 2026'da yapıldı. Teknik özet: [docs/PROJE.md](docs/PROJE.md) · Bütün belgeler: [docs/README.md](docs/README.md)

## Temel özellikler

- Kan grubu uyumluluk matrisine göre otomatik eşleştirme; bağışa uygunluk (son bağıştan beri erkekte 90, kadında 120 gün; yaş 18–65) ve ağırlıklı puanlama
- Haversine ile süzme, en yakın adaylar için OSRM ile gerçek yol mesafesi, kademeli yarıçap genişletme (5 → 10 → 25 → 50 km)
- Leaflet + OpenStreetMap harita görünümü; kabul eden bağışçının hastaneye yol rotası
- Eşleşen bağışçılara e-posta bildirimi; bağışçı e-postadaki bağlantıdan (onay sayfasıyla) ya da bağışçı panelinden kabul / ret eder; talep eden kabulde ve talep karşılanınca e-posta alır
- Roller (bağışçı, talep eden, yönetici), JWT ile giriş, kabule kadar gizlilik, yönetim paneli ve istatistikler
- Türkçe / İngilizce arayüz (sağ üstteki dil seçici)

## Gereksinimlerin karşılanması

Ders kapsamında istenen üç zorunlu gereksinim ve her birinin projedeki karşılığı. Ekran görüntüleri örnek verilerle (seed) çalışan sistemden alındı.

### 1. Harita API'si ile talep ve bağışçı arasındaki mesafe

Bağışçılar önce kuş uçuşu mesafeyle (Haversine) süzülür. En iyi 5 aday için OSRM'den (OpenStreetMap verisiyle çalışan yönlendirme servisi) tek istekte gerçek yol mesafesi ve süresi alınır; bu adayların puanı yol mesafesiyle yeniden hesaplanır ve kendi içlerinde yeniden sıralanır. OSRM 3 saniyede cevap vermezse kuş uçuşu mesafe kullanılır. Sonuç Leaflet + OpenStreetMap haritasında gösterilir; kabul eden bağışçının hastaneye yol rotası da OSRM'den çizilir (H5). Mesafe deneyinde (M9) 8 Adana hastanesi ile 20 bağışçı arasındaki 160 çiftte yol mesafesi kuş uçuşundan ortalama 1,57 kat uzun çıktı ve 8 hastanenin hepsinde ilk beşin sırası değişti ([sonuçlar](docs/mesafe-deneyi/mesafe-deneyi.md)).

| | |
| --- | --- |
| Kod | [haversine.ts](backend/src/services/matching/haversine.ts), [osrm.ts](backend/src/services/matching/osrm.ts) (`getRoadDistances`, `getRoute`), [ResultMap.tsx](frontend/src/components/ResultMap.tsx), [distance-experiment.ts](backend/src/scripts/distance-experiment.ts) (M9) |
| Uç nokta | `POST /api/requests` (eşleştirir), `GET /api/requests/:id/matches` (`distanceKm`, `roadDistanceKm`, `roadDurationMin`, `distanceSource`), `GET /api/requests/:id/matches/:matchId/route` (yol rotası) |
| Test | [haversine.test.ts](backend/tests/haversine.test.ts), [osrm.test.ts](backend/tests/osrm.test.ts), [ResultMap.test.tsx](frontend/src/components/ResultMap.test.tsx) |
| Ekran | [Sonuç haritası ve yol rotası](docs/gorseller/akis/detail_map.png), [yol mesafeli sıralı liste](docs/gorseller/akis/detail_list.png), [mesafe deneyi grafiği](docs/mesafe-deneyi/mesafe-deneyi-sacilim.png) |

### 2. Kan grubu uyumluluk matrisine göre otomatik eşleştirme

Talep oluşunca sistem, hastanın kan grubuna kan verebilecek grupları uyumluluk matrisinden bulur. Bu gruplardaki müsait ve bağışa uygun (son bağış aralığı, yaş) bağışçıları puanlar: `skor = 0,60 · (1 − d / Rmax) + 0,25 · tam_grup + 0,15 · yanıt_oranı`. Yeterli bağışçı (3 × ünite) bulunana kadar arama yarıçapını 5 → 10 → 25 → 50 km genişletir. Eşleşmeler `matches` tablosuna sıralı yazılır. Sonradan kaydolan ya da yeniden müsait olan bağışçı açık taleplere kendiliğinden eşleştirilir (M7).

| | |
| --- | --- |
| Kod | [compatibility.ts](backend/src/services/matching/compatibility.ts) (matris), [eligibility.ts](backend/src/services/matching/eligibility.ts) (uygunluk), [scoring.ts](backend/src/services/matching/scoring.ts) (puan), [matcher.ts](backend/src/services/matching/matcher.ts) (`findMatches`), [radius.ts](backend/src/services/matching/radius.ts) (yarıçap genişletme), [rematch.ts](backend/src/services/rematch.ts) (yeni bağışçı), [requests.ts](backend/src/services/requests.ts) (talep → eşleştirme) |
| Uç nokta | `POST /api/requests`, `GET /api/requests/:id/matches` |
| Test | [compatibility.test.ts](backend/tests/compatibility.test.ts), [eligibility.test.ts](backend/tests/eligibility.test.ts), [scoring.test.ts](backend/tests/scoring.test.ts), [matcher.test.ts](backend/tests/matcher.test.ts), [matching.test.ts](backend/tests/matching.test.ts), [rematch.test.ts](backend/tests/rematch.test.ts), [requests.test.ts](backend/tests/requests.test.ts) (veritabanıyla uçtan uca) |
| Ekran | [Talep formu](docs/gorseller/akis/create.png), [talep özeti](docs/gorseller/akis/detail_summary.png), [sıralı eşleşme listesi](docs/gorseller/akis/detail_list.png) |

### 3. Bildirim mekanizması

Eşleşmeler "bildirim bekliyor" (`pending`) olarak oluşur. Talep oluşunca en uygun 3 × ünite bağışçıya otomatik e-posta gider; e-postası başarıyla gidenler `notified` olur. Her gönderim `notifications` tablosuna `sent` / `failed` olarak yazılır, e-posta hatası talebi bozmaz. Bağışçı, e-postadaki imzalı bağlantıdan (önce onay sayfası açılır, durum ancak onayla değişir) ya da bağışçı panelinden talebi kabul veya reddeder. Kabulde talep eden e-posta alır ve bağışçının telefonunu ve tam konumunu görür; bağış yapıldı olarak işaretlenen eşleşmeler ünite sayısına ulaşınca talep karşılanır ve talep edene haber verilir. Eşleşme bulunamazsa da talep eden bilgilendirilir (N8).

| | |
| --- | --- |
| Kod | [notification.ts](backend/src/services/notification.ts), [email.ts](backend/src/services/email.ts), [requester-notification.ts](backend/src/services/requester-notification.ts) (talep edene), [match-response.ts](backend/src/services/match-response.ts) (kabul / ret), [privacy.ts](backend/src/services/privacy.ts) (kabule kadar gizlilik), [IncomingRequests.tsx](frontend/src/components/IncomingRequests.tsx) (panelden yanıt), [MatchCard.tsx](frontend/src/components/MatchCard.tsx) (durum rozeti, "Bağış yaptı") |
| Uç nokta | `POST /api/requests` (e-postaları gönderir), `GET` + `POST /api/matches/respond` (e-postadaki bağlantı ve onay), `POST /api/matches/:id/respond` (panelden yanıt), `PATCH /api/requests/:id/matches/:matchId` (bağış yapıldı) |
| Test | [email.test.ts](backend/tests/email.test.ts), [requester-notification.test.ts](backend/tests/requester-notification.test.ts), [requests.test.ts](backend/tests/requests.test.ts) (gönderim, `pending` / `notified`), [match-response.test.ts](backend/tests/match-response.test.ts), [privacy.test.ts](backend/tests/privacy.test.ts), [DonorDashboard.test.tsx](frontend/src/pages/DonorDashboard.test.tsx) |
| Ekran | [Bağışçıya gelen e-posta](docs/gorseller/akis/email.png), [e-posta onay sayfası](docs/gorseller/akis/respond_confirm.png), [panelde gelen talep](docs/gorseller/akis/donor_incoming.png), [talep edene "bağışçı kabul etti" e-postası](docs/gorseller/akis/email_requester.png) |

Bütün testler: `npm test` (490 test: shared 36, backend 323, frontend 131). API sözleşmesi: [docs/API.md](docs/API.md).

## Teknoloji yığını

| Katman | Seçim |
| --- | --- |
| Dil | TypeScript (backend ve frontend) |
| Frontend | React + Vite, React Router, Tailwind CSS + shadcn/ui, TanStack Query |
| Harita ve mesafe | Leaflet + OpenStreetMap, Haversine + OSRM |
| Backend | Node.js + Express, Zod |
| Veritabanı | PostgreSQL + Prisma |
| Bildirim | Nodemailer (e-posta) |
| Test | Vitest |

Gerekçeler ve alternatifler: [docs/TEKNOLOJI.md](docs/TEKNOLOJI.md)

## Klasör yapısı

```
shared/     Ortak Zod şemaları, sabitler ve yanıt tipleri (@bdm/shared)
backend/    Express REST API, Prisma şeması, eşleştirme motoru (@bdm/backend)
frontend/   React uygulaması
docs/       Belgeler: rehberler, ekran görüntüleri, mesafe deneyi (docs/README.md)
```

## Canlı demo

Uygulama Render'da yayınlanır (X3). Kurulum, demo hesaplar ve ücretsiz planın sınırları: [docs/YAYIN.md](docs/YAYIN.md).

- Adres: https://blood-donation-match.onrender.com (18 Aralık 2026'dan beri yayında; ücretsiz veritabanının süresi Ocak 2027'de dolar, sonrasında kapanabilir)
- Ücretsiz planda ilk açılış yaklaşık 1 dakika sürebilir. Canlı sürümde bildirim e-postaları gönderilmez (Render ücretsiz planda SMTP portlarını kapatır); e-postayı yerel sürüm gösterir.

## Docker ile tek komutla çalıştırma

Node.js kurmadan bütün sistemi (veritabanı, API ve arayüz) denemek için yalnızca Docker Desktop yeterli. Proje klasöründe:

```bash
docker compose up --build
```

İlk derleme birkaç dakika sürer. API açılışta veritabanı tablolarını (migration) kendisi kurar. İlk seferde örnek verileri yüklemek için ikinci bir terminalde:

```bash
docker compose run --rm api npm run db:seed -w @bdm/backend
```

| Adres | Ne |
| --- | --- |
| http://localhost:5173 | Arayüz (giriş için aşağıdaki seed hesapları) |
| http://localhost:4000/api/health | API |
| `localhost:5432` | PostgreSQL (`postgres` / `postgres`, veritabanı `blood_donation`) |

`.env` dosyası gerekmez; değerler `docker-compose.yml` içindedir ve yalnızca yerel deneme içindir. E-postalar Ethereal deneme kutusuna gider, önizleme bağlantıları `docker compose logs api` çıktısında görünür. Durdurmak için `Ctrl+C` ya da `docker compose down` (veriler `pgdata` biriminde kalır).

> Günlük geliştirmede API ve arayüzü `npm run dev` ile çalıştırırken Docker'da **yalnızca veritabanı** açık olmalı: `docker compose up -d db`. Docker'daki `api` ve `web` açıksa 4000 / 5173 portları çakışır; kapatmak için `docker compose stop api web`.

## Yerel geliştirme

Gerekenler: Node.js 24 LTS, Docker Desktop (ayrıntılar: [docs/KURULUM.md](docs/KURULUM.md)). Docker çalışmazsa ücretsiz bir [Neon](https://neon.tech) veritabanı açıp adresini `backend/.env` içindeki `DATABASE_URL`'e yazmak yeterli; Neon veritabanı kişiseldir, paylaşılmaz.

İlk seferde, proje klasöründe:

```bash
npm install
```

```bash
copy backend\.env.example backend\.env
```

`backend/.env` içindeki `JWT_SECRET` değerini uzun, rastgele bir metinle değiştir. Sonra Docker açıkken veritabanı tablolarını kur:

```bash
docker compose up -d db
```

```bash
npm run db:setup
```

Ardından örnek verileri (Adana çevresinde 20 bağışçı, 1 demo talep eden ve 1 yönetici hesabı) yükle:

```bash
npm run db:seed
```

Seed hesaplarıyla giriş denemek için (`POST /api/auth/login`; şifre yalnızca geliştirme içindir, `backend/prisma/seed-data.ts`):

| Hesap | E-posta | Şifre |
| --- | --- | --- |
| Demo talep eden (`requester`) | `demo.talep@seed.test` | `Demo.Sifre1` |
| Bağışçılar (`donor`), örn. Ayşe Yılmaz | `ayse.yilmaz@seed.test` | `Demo.Sifre1` |
| Yönetici (`admin`, admin paneli) | `admin@seed.test` | `Demo.Sifre1` |

Her çalışmada (yalnızca veritabanı Docker'da, API ve arayüz `npm run dev` ile):

```bash
docker compose up -d db
```

```bash
npm run dev
```

API `http://localhost:4000/api/health` adresinde `{"status":"ok"}` döner. Site `http://localhost:5173` adresinde açılır.

| Komut | Ne yapar |
| --- | --- |
| `npm run dev` | Geliştirme sunucularını başlatır (kod değişince kendiliğinden yeniden başlar) |
| `npm test` | Bütün testleri çalıştırır |
| `npm run typecheck` | TypeScript tip kontrolü |
| `npm run lint` | ESLint |
| `npm run format` | Prettier ile biçimlendirir |
| `npm run db:setup` | Bekleyen veritabanı değişikliklerini (migration) uygular; `git pull` sonrası şema değiştiyse de çalıştırılır |
| `npm run db:seed` | Örnek verileri yükler. Tekrar çalıştırılabilir: `@seed.test` hesaplarını (ve demo taleplerini) silip baştan yazar, kendi eklediklerine dokunmaz |
| `npm run db:studio` | Tabloları tarayıcıda görüntüleme aracı (Prisma Studio) |

PR açmadan önce `npm run typecheck`, `npm run lint` ve `npm test` hatasız geçmeli.

## Katkı

- API sözleşmesi (istek/yanıt örnekleri): [docs/API.md](docs/API.md)
- Kim ne yapıyor (vize ve final görevleri): [docs/GOREV_DAGILIMI.md](docs/GOREV_DAGILIMI.md)
- İlk kurulum (Git, Node.js, Docker, repoyu klonlama): [docs/KURULUM.md](docs/KURULUM.md)
- Branch ve PR kuralları: [CONTRIBUTING.md](CONTRIBUTING.md)
