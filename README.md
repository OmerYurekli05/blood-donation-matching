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
shared/     Ortak Zod şemaları ve sabitler
backend/    Express REST API, Prisma şeması, eşleştirme motoru
frontend/   React uygulaması
docs/       Mimari diyagramı, rapor taslakları
```

## Yerel geliştirme

```bash
docker compose up -d   # PostgreSQL
```

Backend ve frontend kurulum adımları iskelet hazırlandıkça eklenecek.

## Katkı

- API sözleşmesi (istek/yanıt örnekleri): [docs/API.md](docs/API.md)
- Kim ne yapıyor (vize ve final görevleri): [docs/GOREV_DAGILIMI.md](docs/GOREV_DAGILIMI.md)
- İlk kurulum (Git, Antigravity, repoyu klonlama): [docs/KURULUM.md](docs/KURULUM.md)
- Branch ve PR kuralları: [CONTRIBUTING.md](CONTRIBUTING.md)
