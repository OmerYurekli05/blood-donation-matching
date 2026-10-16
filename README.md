# Blood Donation Matching System

Acil kan ihtiyacı olan hastaları, uygun kan grubuna ve konuma sahip gönüllü bağışçılarla eşleştiren platform.
Çukurova Üniversitesi · Bilgisayar Mühendisliği · CEN317 Engineering Design (proje no. 49).

![Sistem mimarisi](docs/mimari_diyagrami.webp)

> Mimari ve teknoloji seçimleri henüz kesin değil. Güncel plan ve kararlar için [CLAUDE.md](CLAUDE.md) dosyasına bakın.

## Temel özellikler

- Kan grubu uyumluluk matrisine göre otomatik eşleştirme
- Haversine ile mesafe hesabı, kademeli yarıçap genişletme (5 → 10 → 25 → 50 km)
- Leaflet + OpenStreetMap harita görünümü
- E-posta (ve ileride push) bildirimleri

## Teknoloji yığını (taslak)

| Katman | Seçim |
| --- | --- |
| Frontend | React + Vite, Tailwind CSS, Leaflet |
| Backend | Node.js + Express (alternatif: FastAPI) |
| Veritabanı | PostgreSQL + Prisma |
| Bildirim | Nodemailer, Firebase FCM |

## Klasör yapısı

```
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

- Kim ne yapıyor (vize ve final görevleri): [docs/GOREV_DAGILIMI.md](docs/GOREV_DAGILIMI.md)
- İlk kurulum (Git, Antigravity, repoyu klonlama): [docs/KURULUM.md](docs/KURULUM.md)
- Branch ve PR kuralları: [CONTRIBUTING.md](CONTRIBUTING.md)
