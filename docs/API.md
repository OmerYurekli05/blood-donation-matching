# API Sözleşmesi

Görev: **B8** (Ömer). Backend (Ömer, Eda, Barış) ve frontend (Deniz, Barış) bu belgeye göre yazılır. **19 Ekim 2026'da dondurulur.** Sonrasında değişiklik gerekirse PR ile, ekibe haber verilerek yapılır.

Bu belgedeki alan adları, tipler ve kurallar `shared/` paketindeki Zod şemalarıyla birebir aynı olmalıdır. İkisi çelişirse doğru olan bu belgedir; şema düzeltilir.

> **Finalde giriş eklendi (B4):** `POST /api/auth/login` ve `GET /api/auth/me` çalışıyor. Talep uçları (`POST /api/requests`, `GET /api/requests/:id`, `GET /api/requests/:id/matches`) artık `Authorization: Bearer <token>` ister: token yok, geçersiz ya da süresi dolmuşsa `401 UNAUTHORIZED`, rol `requester` değilse `403 FORBIDDEN`. Talebin oturumdaki kullanıcıya yazılması ve başkasının talebinde `404` kuralı B10'da gelecek; o zamana kadar talepler hâlâ demo talep eden hesabına yazılır. Aşağıdaki vize notunda "giriş yoktur" kısmı artık geçerli değildir.
>
> **Vizede uygulanan kısım (19 Ekim kararı):** `GET /api/health`, `POST /api/auth/register`, `POST /api/requests`, `GET /api/requests/:id`, `GET /api/requests/:id/matches`. Vizede **giriş yoktur**: talep uçları token istemez, talepler seed'deki "demo talep eden" hesabına yazılır, `401`/`403` dönmez. 25 Ekim kararıyla vizeye alınanlar: `POST /api/requests` en iyi K = 3 × `unitsNeeded` bağışçıya otomatik e-posta gönderir (geliştirmede Ethereal deneme kutusu; e-posta hatası talebi bozmaz, `notifications` tablosuna `failed` yazılır); en yakın 5 aday için OSRM'den yol mesafesi alınır (`roadDistanceKm`, `roadDurationMin` dolu, `distanceSource: "osrm"`), OSRM 3 sn içinde cevap vermezse bu alanlar `null`, `distanceSource` `haversine` olur. Gövde ve yanıt biçimleri aşağıdaki gibidir; finalde giriş eklenince değişmez. Ayrıntı: [GOREV_DAGILIMI.md](GOREV_DAGILIMI.md).

---

## Genel kurallar

| Konu | Kural |
| --- | --- |
| Adres | Tüm uç noktalar `/api` altında. Geliştirmede backend `http://localhost:4000`, frontend `http://localhost:5173`; Vite, `/api` isteklerini backend'e yönlendirir (proxy). |
| Biçim | İstek ve yanıt gövdeleri JSON. Başlık: `Content-Type: application/json`. |
| Alan adları | **camelCase** (`patientBloodType`, `unitsNeeded`). Veritabanında snake_case kalabilir; dönüşümü Prisma yapar (`@map`). |
| Kimlikler (id) | **cuid** metinleri, örn. `"cm4k2x9v00003ld8a1b2c3d4"`. Sıralı sayı kullanılmaz. |
| Tarih ve saat | ISO 8601, UTC: `"2026-10-25T14:30:00.000Z"`. Ekranda Türkiye saatine frontend çevirir. |
| Mesafe ve süre | Kilometre (`...Km`, ondalıklı, 1 basamak) ve dakika (`...Min`, tam sayı). |
| Kimlik doğrulama | Korumalı uçlarda `Authorization: Bearer <token>`. Token **JWT**, ömrü **7 gün**, yenileme (refresh) yok. Süresi dolunca kullanıcı yeniden giriş yapar. |
| Dil | Hata mesajları (`message`) **Türkçe** ve kullanıcıya gösterilebilir. Kod içi adlar İngilizce. |
| Sayfalama | Vizede yok. Listeler tümüyle döner. |

### Sabit değerler (enum)

Hepsi `shared/` içinde tek yerde tanımlanır. Ekranda gösterilecek Türkçe etiketler de orada durur.

| Ad | Değerler | Ekran etiketi |
| --- | --- | --- |
| `BloodType` | `A_POS`, `A_NEG`, `B_POS`, `B_NEG`, `AB_POS`, `AB_NEG`, `O_POS`, `O_NEG` | A Rh+, A Rh−, B Rh+, B Rh−, AB Rh+, AB Rh−, 0 Rh+, 0 Rh− |
| `Role` | `donor`, `requester`, `admin` | Bağışçı, Talep eden, Yönetici |
| `Urgency` | `critical`, `high`, `normal` | Kritik, Yüksek, Normal |
| `RequestStatus` | `open`, `fulfilled`, `cancelled`, `expired` | Açık, Karşılandı, İptal edildi, Süresi doldu |
| `MatchStatus` | `pending`, `notified`, `accepted`, `declined`, `expired`, `donated` | Bildirim bekliyor, Bildirildi, Kabul etti, Reddetti, Süresi doldu, Bağış yaptı |
| `DistanceSource` | `osrm`, `haversine` | Yol mesafesi, Kuş uçuşu |
| `Gender` | `male`, `female` | Erkek, Kadın |

Kan grubunda uluslararası **O harfi** kullanılır (`O_NEG`); ekranda Türkçe alışkanlıkla "0 Rh−" yazılır.

### Hata biçimi

Başarısız her yanıt aynı biçimdedir:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Gönderilen bilgilerde hata var.",
    "details": [
      { "path": "unitsNeeded", "message": "En az 1 ünite olmalı." }
    ]
  }
}
```

`details` yalnızca `VALIDATION_ERROR`'da bulunur; `path`, hatalı alanın adıdır (iç içe alanlarda `donor.bloodType` gibi).

| HTTP | `code` | Ne zaman |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Gövde ya da parametre Zod şemasına uymuyor |
| 401 | `UNAUTHORIZED` | Token yok, geçersiz ya da süresi dolmuş |
| 401 | `INVALID_CREDENTIALS` | Girişte e-posta ya da şifre yanlış (hangisi olduğu söylenmez) |
| 403 | `FORBIDDEN` | Giriş yapılmış ama rol yetmiyor (örn. bağışçı talep oluşturmaya çalışıyor) |
| 404 | `NOT_FOUND` | Kayıt yok **ya da kullanıcıya ait değil** (başkasının talebinin var olduğu da gizlenir) |
| 409 | `EMAIL_TAKEN` | Bu e-posta ile kayıtlı kullanıcı var |
| 500 | `INTERNAL_ERROR` | Beklenmeyen hata. Ayrıntı yalnızca sunucu günlüğüne yazılır, kullanıcıya gösterilmez |

---

## Vize uç noktaları

| Metot ve yol | Ne yapar | Kim | Görev |
| --- | --- | --- | --- |
| `GET /api/health` | Sunucu ayakta mı | Herkes | B1 |
| `POST /api/auth/register` | Kayıt olur, token döner | Herkes | B3 |
| `POST /api/auth/login` | Giriş yapar, token döner | Herkes | B3 |
| `GET /api/auth/me` | Oturumdaki kullanıcı | Giriş yapmış | B3 |
| `POST /api/requests` | Talep oluşturur, eşleştirir, e-posta gönderir | `requester` | B6, B7 |
| `GET /api/requests/:id` | Talep detayı | `requester` (sahibi) | B6 |
| `GET /api/requests/:id/matches` | Eşleşen bağışçılar, sıralı | `requester` (sahibi) | B7 |

### `GET /api/health`

Korumasız. Frontend ve testler sunucunun ayakta olduğunu buradan anlar.

**200**

```json
{ "status": "ok", "time": "2026-10-25T14:30:00.000Z" }
```

---

### `POST /api/auth/register`

Korumasız. Başarılı kayıttan sonra kullanıcı **giriş yapmış sayılır**: yanıtta token döner, ayrıca giriş isteği gerekmez.

**İstek: bağışçı**

```json
{
  "name": "Ayşe Yılmaz",
  "email": "ayse@example.com",
  "password": "Guclu.Sifre1",
  "phone": "+905551112233",
  "role": "donor",
  "donor": {
    "bloodType": "O_NEG",
    "latitude": 37.0017,
    "longitude": 35.3289,
    "gender": "female",
    "birthDate": "1999-04-12",
    "lastDonationDate": "2026-05-20"
  }
}
```

**İstek: talep eden** (hastane görevlisi ya da hasta yakını)

```json
{
  "name": "Mehmet Kaya",
  "email": "mehmet@example.com",
  "password": "Guclu.Sifre1",
  "role": "requester"
}
```

| Alan | Tip | Kural |
| --- | --- | --- |
| `name` | metin | Zorunlu, 2–100 karakter |
| `email` | metin | Zorunlu, geçerli e-posta, küçük harfe çevrilip saklanır, benzersiz |
| `password` | metin | Zorunlu, 8–72 karakter |
| `phone` | metin | İsteğe bağlı |
| `role` | `donor` \| `requester` | Zorunlu. `admin` kayıtla alınamaz (seed ile oluşturulur) |
| `donor` | nesne | `role` = `donor` ise **zorunlu**, `requester` ise **gönderilmez** |
| `donor.bloodType` | `BloodType` | Zorunlu |
| `donor.latitude` | sayı | Zorunlu, −90…90 |
| `donor.longitude` | sayı | Zorunlu, −180…180 |
| `donor.gender` | `Gender` | İsteğe bağlı (finaldeki 90/120 gün kuralı için) |
| `donor.birthDate` | tarih (`YYYY-MM-DD`) | İsteğe bağlı (finaldeki yaş kuralı için) |
| `donor.lastDonationDate` | tarih (`YYYY-MM-DD`) | İsteğe bağlı |

Bağışçı kaydında `isAvailable` otomatik olarak `true` başlar (müsaitlik anahtarı finale kaldı).

**201**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "cm4k2x9v00003ld8a1b2c3d4",
    "name": "Ayşe Yılmaz",
    "email": "ayse@example.com",
    "phone": "+905551112233",
    "role": "donor",
    "createdAt": "2026-10-20T09:15:00.000Z",
    "donor": {
      "bloodType": "O_NEG",
      "latitude": 37.0017,
      "longitude": 35.3289,
      "isAvailable": true,
      "gender": "female",
      "birthDate": "1999-04-12",
      "lastDonationDate": "2026-05-20"
    }
  }
}
```

Talep eden için `user.donor` alanı `null` döner. Şifre ya da şifre özeti hiçbir yanıtta yer almaz.

**Hatalar:** `400 VALIDATION_ERROR`, `409 EMAIL_TAKEN`

---

### `POST /api/auth/login`

Korumasız.

**İstek**

```json
{ "email": "ayse@example.com", "password": "Guclu.Sifre1" }
```

**200**: Kayıtla aynı biçimde `{ "token": "...", "user": { ... } }`.

**Hatalar:** `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`

---

### `GET /api/auth/me`

Korumalı. Frontend sayfa yenilendiğinde token'ın hâlâ geçerli olup olmadığını ve kullanıcının rolünü buradan öğrenir.

**200**

```json
{ "user": { "id": "...", "name": "Ayşe Yılmaz", "email": "ayse@example.com", "phone": "+905551112233", "role": "donor", "createdAt": "...", "donor": { "...": "kayıttaki gibi" } } }
```

**Hatalar:** `401 UNAUTHORIZED`

---

### `POST /api/requests`

Korumalı, yalnızca `requester`.

Sunucu bu istekte **sırayla** şunları yapar:
1. Talebi kaydeder (`status: "open"`, `expiresAt` = oluşturulma + 48 saat).
2. Eşleştirmeyi çalıştırır (`findMatches`): uyumlu ve müsait bağışçıları Haversine ile süzer, yarıçapı 5 → 10 → 25 → 50 km genişletir, en yakın 5 aday için OSRM'den yol mesafesi ister (3 sn zaman aşımı, olmazsa Haversine kullanılır), mesafeye göre sıralar.
3. Bulunan bağışçıları `matches` tablosuna `pending` (bildirim bekliyor) olarak yazar.
4. En iyi K = 3 × `unitsNeeded` bağışçıya e-posta gönderir; e-postası **başarıyla** gidenler `notified` olur ve `notifiedAt` dolar. **E-posta hatası talebi başarısız yapmaz**; hata `notifications` tablosuna `failed` olarak yazılır, o eşleşme `pending` kalır. K'nın dışında kalanlar da `pending` kalır.
5. Yanıtı döner. Frontend yanıttaki `id` ile talep detayı sayfasına geçer.

**İstek**

```json
{
  "patientBloodType": "A_POS",
  "unitsNeeded": 2,
  "hospitalName": "Balcalı Hastanesi",
  "latitude": 37.0602,
  "longitude": 35.3597,
  "urgency": "critical"
}
```

| Alan | Tip | Kural |
| --- | --- | --- |
| `patientBloodType` | `BloodType` | Zorunlu |
| `unitsNeeded` | tam sayı | Zorunlu, 1–10 |
| `hospitalName` | metin | Zorunlu, 2–150 karakter |
| `latitude`, `longitude` | sayı | Zorunlu, geçerli koordinat |
| `urgency` | `Urgency` | Zorunlu |

**201**

```json
{
  "request": {
    "id": "cm4k3a1b20007ld8e5f6g7h8",
    "patientBloodType": "A_POS",
    "unitsNeeded": 2,
    "hospitalName": "Balcalı Hastanesi",
    "latitude": 37.0602,
    "longitude": 35.3597,
    "urgency": "critical",
    "status": "open",
    "searchRadiusKm": 10,
    "matchCount": 6,
    "createdAt": "2026-10-25T14:30:00.000Z",
    "expiresAt": "2026-10-27T14:30:00.000Z"
  }
}
```

- `searchRadiusKm`: Eşleştirmenin vardığı son yarıçap (5, 10, 25 ya da 50). Haritadaki daire bu değerle çizilir.
- `matchCount`: Bulunan bağışçı sayısı. **0 olabilir**; bu bir hata değildir, frontend "50 km içinde uyumlu bağışçı bulunamadı" mesajı gösterir.

**Hatalar:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`

---

### `GET /api/requests/:id`

Korumalı, yalnızca talebin sahibi olan `requester`.

**200**: `{ "request": { ... } }`, biçimi `POST /api/requests` yanıtıyla aynı.

**Hatalar:** `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`

---

### `GET /api/requests/:id/matches`

Korumalı, yalnızca talebin sahibi olan `requester`. Talep detayı sayfasındaki harita ve sıralı liste bu yanıttan çizilir.

**200**

```json
{
  "requestId": "cm4k3a1b20007ld8e5f6g7h8",
  "searchRadiusKm": 10,
  "matches": [
    {
      "id": "cm4k3a1c90009ld8i9j0k1l2",
      "rank": 1,
      "status": "notified",
      "notifiedAt": "2026-10-25T14:30:02.000Z",
      "distanceKm": 2.4,
      "roadDistanceKm": 3.1,
      "roadDurationMin": 7,
      "distanceSource": "osrm",
      "donor": {
        "id": "cm4k2x9v00003ld8a1b2c3d4",
        "name": "Ayşe Yılmaz",
        "bloodType": "O_NEG",
        "latitude": 37.0017,
        "longitude": 35.3289
      }
    },
    {
      "id": "cm4k3a1c9000ald8m3n4o5p6",
      "rank": 6,
      "status": "notified",
      "notifiedAt": "2026-10-25T14:30:02.000Z",
      "distanceKm": 8.7,
      "roadDistanceKm": null,
      "roadDurationMin": null,
      "distanceSource": "haversine",
      "donor": { "id": "...", "name": "...", "bloodType": "A_POS", "latitude": 37.04, "longitude": 35.27 }
    }
  ]
}
```

- Liste `rank`'e göre artan sırada gelir; `rank` 1 en uygun bağışçıdır.
- `distanceKm`: Her zaman dolu, Haversine (kuş uçuşu).
- `roadDistanceKm`, `roadDurationMin`: OSRM'den gelen yol mesafesi ve süresi. Sadece en yakın 5 aday için, ve OSRM cevap verdiyse dolu; diğerlerinde `null`.
- `status`: `pending` ise bağışçıya henüz bildirim gitmedi (K'nın dışında kaldı ya da e-postası başarısız oldu), `notifiedAt` `null`'dır; `notified` ise e-posta gitti.
- `distanceSource`: Sıralamada ve ekranda hangi mesafenin kullanıldığı. `osrm` ise ekranda yol mesafesi, değilse kuş uçuşu gösterilir.
- Bağışçının **telefonu ve e-postası bu yanıtta yoktur.** Konum vizede tam döner; finaldeki gizlilik kuralıyla ~500 m'ye yuvarlanacak (alan adları değişmeyecek).

**Hatalar:** `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`

---

## Final uç noktaları (taslak)

Vizede yazılmaz. Ayrıntıları finale geçerken bu belgeye eklenir; şimdilik yer ayırmak ve isim çakışmasını önlemek için listelenmiştir.

| Metot ve yol | Ne yapar | Kim |
| --- | --- | --- |
| `GET /api/requests` | Kendi taleplerimi listele | `requester` |
| `PATCH /api/requests/:id/status` | Talebi kapat ya da iptal et | `requester` (sahibi) |
| `GET /api/donors/me`, `PUT /api/donors/me` | Bağışçı profili | `donor` |
| `PATCH /api/donors/me/availability` | Müsaitlik anahtarı | `donor` |
| `GET /api/donors/me/matches` | Bağışçıya gelen talepler | `donor` |
| `GET /api/matches/respond?token=...&answer=accept\|decline` | E-postadaki butondan kabul / ret (imzalı token, giriş gerekmez) | Herkes (token ile) |
| `GET /api/geo/geocode?q=` | Adresten konum (Nominatim vekili) | Giriş yapmış |
| `GET /api/admin/users`, `GET /api/admin/requests`, `DELETE /api/admin/requests/:id`, `GET /api/admin/stats` | Yönetim | `admin` |

---

## `shared/` paketindeki karşılıklar

Bu belgedeki gövdeler `shared/src/` içinde şu adlarla tanımlanır; frontend formları ve backend doğrulaması aynı şemayı kullanır.

| Şema | Kullanıldığı yer |
| --- | --- |
| `bloodTypeSchema`, `urgencySchema`, `roleSchema`, `genderSchema` ve etiket tabloları (`BLOOD_TYPE_LABELS` vb.) | Her yer |
| `registerSchema` | `POST /api/auth/register`, kayıt formu (F4) |
| `loginSchema` | `POST /api/auth/login`, giriş formu (F3) |
| `createRequestSchema` | `POST /api/requests`, talep oluştur formu (F6) |
| `AuthResponse`, `UserDto`, `BloodRequestDto`, `MatchDto`, `MatchesResponse`, `ApiError` tipleri | Yanıt tipleri; frontend'in API istemcisi (F2) bunları kullanır |

## Veritabanına yansıyan eklemeler

Sözleşme, `CLAUDE.md`'deki şemaya şu alanları ekler (B2'de Prisma şemasına yazılır):

| Tablo | Yeni alan | Neden |
| --- | --- | --- |
| `blood_requests` | `search_radius_km` | Haritadaki yarıçap dairesi ve `searchRadiusKm` |
| `matches` | `rank`, `road_distance_km`, `road_duration_min`, `distance_source` | Sıralı liste ve OSRM sonucu |

Talep durumlarından `matching` çıkarıldı: eşleştirme istek içinde bittiği için talep doğrudan `open` olarak kalır.
