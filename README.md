# Blood Donation Matching System

Acil kan ihtiyacı olan hastaları, uygun kan grubuna ve konuma sahip gönüllü bağışçılarla eşleştiren platform.
Çukurova Üniversitesi · Bilgisayar Mühendisliği · CEN317 Engineering Design (proje no. 49).

![Sistem mimarisi](docs/mimari_diyagrami.webp)

> Güncel plan ve kararlar için [CLAUDE.md](CLAUDE.md), görev dağılımı için [docs/GOREV_DAGILIMI.md](docs/GOREV_DAGILIMI.md).

## Temel özellikler

- Kan grubu uyumluluk matrisine göre otomatik eşleştirme
- Haversine ile süzme, en yakın adaylar için OSRM ile gerçek yol mesafesi, kademeli yarıçap genişletme (5 → 10 → 25 → 50 km)
- Leaflet + OpenStreetMap harita görünümü
- E-posta (ve ileride push) bildirimleri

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
docs/       Mimari diyagramı, rapor taslakları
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
