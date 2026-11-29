# Blood Donation Matching System

Acil kan ihtiyacı olan hastaları, uygun kan grubuna ve konuma sahip gönüllü bağışçılarla eşleştiren platform.
Çukurova Üniversitesi · Bilgisayar Mühendisliği · CEN317 Engineering Design (proje no. 49).

![Sistem mimarisi](docs/mimari_diyagrami.webp)

> Güncel plan ve kararlar için [CLAUDE.md](CLAUDE.md), görev dağılımı için [docs/GOREV_DAGILIMI.md](docs/GOREV_DAGILIMI.md).

## Temel özellikler

- Kan grubu uyumluluk matrisine göre otomatik eşleştirme
- Haversine ile süzme, en yakın adaylar için OSRM ile gerçek yol mesafesi, kademeli yarıçap genişletme (5 → 10 → 25 → 50 km)
- Leaflet + OpenStreetMap harita görünümü
- Eşleşen bağışçılara e-posta bildirimi; bağışçı e-postadaki bağlantıdan kabul / ret eder (panelden yanıt ucu hazır, panel butonları F9 [#62](https://github.com/OmerYurekli05/blood-donation-matching/issues/62) ile gelecek)

## Gereksinimlerin karşılanması

Ders kapsamında istenen üç zorunlu gereksinim ve her birinin projedeki karşılığı. Ekran görüntüleri ara rapordan (`docs/report/sekiller/`).

### 1. Harita API'si ile talep ve bağışçı arasındaki mesafe

Bağışçılar önce kuş uçuşu mesafeyle (Haversine) süzülür. En yakın 5 aday için OSRM'den (OpenStreetMap verisiyle çalışan yönlendirme servisi) gerçek yol mesafesi ve süresi alınır ve bu adaylar yol mesafesine göre yeniden sıralanır. OSRM 3 saniyede cevap vermezse kuş uçuşu mesafe kullanılır. Sonuç Leaflet + OpenStreetMap haritasında gösterilir.

| | |
| --- | --- |
| Kod | [haversine.ts](backend/src/services/matching/haversine.ts), [osrm.ts](backend/src/services/matching/osrm.ts), [ResultMap.tsx](frontend/src/components/ResultMap.tsx) |
| Uç nokta | `POST /api/requests` (eşleştirir), `GET /api/requests/:id/matches` (`distanceKm`, `roadDistanceKm`, `roadDurationMin`, `distanceSource`) |
| Test | [haversine.test.ts](backend/tests/haversine.test.ts), [osrm.test.ts](backend/tests/osrm.test.ts), [ResultMap.test.tsx](frontend/src/components/ResultMap.test.tsx) |
| Ekran | [Sonuç haritası](docs/report/sekiller/fig4_3.png), [yol mesafeli sıralı liste](docs/report/sekiller/fig4_4.png) |

### 2. Kan grubu uyumluluk matrisine göre otomatik eşleştirme

Talep oluşunca sistem, hastanın kan grubuna kan verebilecek grupları uyumluluk matrisinden bulur. Bu gruplardaki müsait bağışçıları mesafeye göre sıralar. Yeterli bağışçı (3 × ünite) bulunana kadar arama yarıçapını 5 → 10 → 25 → 50 km genişletir. Eşleşmeler `matches` tablosuna sıralı yazılır.

| | |
| --- | --- |
| Kod | [compatibility.ts](backend/src/services/matching/compatibility.ts) (matris), [matcher.ts](backend/src/services/matching/matcher.ts) (`findMatches`), [radius.ts](backend/src/services/matching/radius.ts) (yarıçap genişletme), [requests.ts](backend/src/services/requests.ts) (talep → eşleştirme) |
| Uç nokta | `POST /api/requests`, `GET /api/requests/:id/matches` |
| Test | [compatibility.test.ts](backend/tests/compatibility.test.ts), [matcher.test.ts](backend/tests/matcher.test.ts), [matching.test.ts](backend/tests/matching.test.ts), [requests.test.ts](backend/tests/requests.test.ts) (veritabanıyla uçtan uca) |
| Ekran | [Talep formu](docs/report/sekiller/fig4_2.png), [sıralı eşleşme listesi](docs/report/sekiller/fig4_4.png) |

### 3. Bildirim mekanizması

Eşleşmeler "bildirim bekliyor" (`pending`) olarak oluşur. Talep oluşunca en uygun 3 × ünite bağışçıya otomatik e-posta gider; e-postası başarıyla gidenler `notified` olur. Her gönderim `notifications` tablosuna `sent` / `failed` olarak yazılır, e-posta hatası talebi bozmaz. Bağışçı, e-postadaki imzalı bağlantıdan ya da bağışçı panelinden talebi kabul veya reddeder. Kabulden sonra talep eden, bağışçının telefonunu ve tam konumunu görür.

| | |
| --- | --- |
| Kod | [notification.ts](backend/src/services/notification.ts), [email.ts](backend/src/services/email.ts), [match-response.ts](backend/src/services/match-response.ts) (kabul / ret), [privacy.ts](backend/src/services/privacy.ts) (kabule kadar gizlilik) |
| Uç nokta | `POST /api/requests` (e-postaları gönderir), `GET /api/matches/respond` (e-postadaki bağlantı), `POST /api/matches/:id/respond` (panelden yanıt) |
| Test | [email.test.ts](backend/tests/email.test.ts), [requests.test.ts](backend/tests/requests.test.ts) (gönderim, `pending` / `notified`), [match-response.test.ts](backend/tests/match-response.test.ts), [privacy.test.ts](backend/tests/privacy.test.ts) |
| Ekran | [Bağışçıya gelen e-posta](docs/report/sekiller/fig4_5.png) |

> Final haftasında eklenecekler: mesafe deneyi sonucu (M9, #71), talep edene bildirim (N8, #60), uygunluk kuralları (X2, #52), kabul eden bağışçının yol rotası (H5, #70), panelden kabul / ret butonları (F9, #62), talep detayında kabul eden bağışçının telefonu (F14, #61).

Bütün testler: `npm test` ([çıktı örneği](docs/report/sekiller/fig4_6.png)). API sözleşmesi: [docs/API.md](docs/API.md).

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
docs/       Mimari diyagramı, vize ve final raporları (docs/report/)
```

## Canlı demo

Uygulama Render'da yayınlanır (X3). Kurulum, demo hesaplar ve ücretsiz planın sınırları: [docs/YAYIN.md](docs/YAYIN.md).

- Adres: _yayına alınınca buraya yazılacak_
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

API `http://localhost:4000/api/health` adresinde `{"status":"ok"}` döner. Frontend eklenince site `http://localhost:5173` adresinde açılacak.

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
- İlk kurulum (Git, Antigravity, repoyu klonlama): [docs/KURULUM.md](docs/KURULUM.md)
- Branch ve PR kuralları: [CONTRIBUTING.md](CONTRIBUTING.md)
