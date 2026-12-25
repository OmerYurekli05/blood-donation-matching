# API Sözleşmesi

Görev: **B8** (Ömer). Backend (Ömer, Eda, Barış) ve frontend (Deniz, Barış) bu belgeye göre yazılır. **19 Ekim 2026'da dondurulur.** Sonrasında değişiklik gerekirse PR ile, ekibe haber verilerek yapılır.

Bu belgedeki alan adları, tipler ve kurallar `shared/` paketindeki Zod şemalarıyla birebir aynı olmalıdır. İkisi çelişirse doğru olan bu belgedir; şema düzeltilir.

> **Finalde giriş (B4) ve talep sahipliği (B10) eklendi:** `POST /api/auth/login` ve `GET /api/auth/me` çalışıyor. Talep uçları (`POST /api/requests`, `GET /api/requests/:id`, `GET /api/requests/:id/matches`) `Authorization: Bearer <token>` ister: token yok, geçersiz ya da süresi dolmuşsa `401 UNAUTHORIZED`, rol `requester` değilse `403 FORBIDDEN`. Talepler oturumdaki kullanıcının kimliğine yazılır; başkasının talebini okumaya çalışmak ya da var olmayan talep `404 NOT_FOUND` döner (B10). Süresi dolan talepler zamanlanmış iş ile otomatik olarak kapatılır (B17). Aşağıdaki vize notunda "giriş yoktur" kısmı artık geçerli değildir.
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
| 409 | `INVALID_STATUS` | Kayıt bu işlem için uygun durumda değil (örn. eşleşmeye zaten yanıt verilmiş ya da talep artık açık değil) |
| 429 | `RATE_LIMITED` | İstek sınırı aşıldı (talep eden başına saatte en fazla 5 talep; kayıt ve giriş için IP başına 15 dakikada 20 istek) |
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
| `phone` | metin | `role` = `donor` ise **zorunlu**, `requester` ise isteğe bağlı (B18). Boşluk, tire, nokta ve parantezler temizlenir; `05XXXXXXXXX`, `5XXXXXXXXX`, `905XXXXXXXXX`, `+905XXXXXXXXX` biçimleri kabul edilip `+905XXXXXXXXX` olarak saklanır |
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

**Hatalar:** `400 VALIDATION_ERROR`, `409 EMAIL_TAKEN`, `429 RATE_LIMITED`

---

### `POST /api/auth/login`

Korumasız.

**İstek**

```json
{ "email": "ayse@example.com", "password": "Guclu.Sifre1" }
```

**200**: Kayıtla aynı biçimde `{ "token": "...", "user": { ... } }`.

**Hatalar:** `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`, `429 RATE_LIMITED`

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
2. `findMatches` müsait ve kan grubu uyumlu adaylara yaş ve son bağış süzgecini uygular. Haversine ile arama yarıçapını 5 → 10 → 25 → 50 km genişletir. Puanın %60'ı bulunan yarıçapa göre mesafe, %25'i tam kan grubu uyumu ve %15'i geçmiş kabul oranıdır. Kabul oranı, bildirim giden eşleşmeler içindeki `accepted` ve `donated` payıdır. Bildirim geçmişi yoksa 0,5 kullanılır. İlk 5 aday için OSRM yol mesafesi ister ve gelen mesafelerle bu adayların puanını ve kendi içindeki sırasını günceller. OSRM için zaman aşımı 3 saniyedir ve yanıt yoksa Haversine kullanılır.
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

**Hatalar:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `429 RATE_LIMITED`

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
      "score": 0.813,
      "donor": {
        "id": "cm4k2x9v00003ld8a1b2c3d4",
        "name": "Ayşe Yılmaz",
        "bloodType": "O_NEG",
        "latitude": 37.0000,
        "longitude": 35.3300,
        "phone": null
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
      "score": null,
      "donor": { "id": "...", "name": "...", "bloodType": "A_POS", "latitude": 37.0400, "longitude": 35.2700, "phone": null }
    }
  ]
}
```

- Liste `rank`'e göre artan sırada gelir; `rank` 1 en uygun bağışçıdır.
- `distanceKm`: Her zaman dolu, Haversine (kuş uçuşu).
- `roadDistanceKm`, `roadDurationMin`: OSRM'den gelen yol mesafesi ve süresi. Sadece en yakın 5 aday için, ve OSRM cevap verdiyse dolu; diğerlerinde `null`.
- `status`: `pending` ise bağışçıya henüz bildirim gitmedi (K'nın dışında kaldı ya da e-postası başarısız oldu), `notifiedAt` `null`'dır; `notified` ise e-posta gitti.
- `score` 0–1 aralığında, üç ondalığa yuvarlanmış eşleşme puanıdır. Puanlamadan önce kaydedilen eşleşmelerde `null` olabilir. Puan eşitse kullanılan mesafesi daha kısa olan aday öne geçer.
- `distanceSource`: Sıralamada ve ekranda hangi mesafenin kullanıldığı. `osrm` ise ekranda yol mesafesi, değilse kuş uçuşu gösterilir.
- **Gizlilik kuralı (B12):** Eşleşme durumu `accepted` ya da `donated` olana kadar bağışçının telefonu `null` döner ve konumu yaklaşık ~500 metreye yuvarlanır (enlem ve boylamda 0.005° adımla). Bağışçı talebi kabul ettiğinde (`accepted` veya `donated`) gerçek konumu ve iletişim için telefon numarası (`phone`) talep edene açılır. Bağışçının e-postası hiçbir durumda bu yanıtta yer almaz.

**Hatalar:** `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`

---

## Final uç noktaları

Aşağıdaki tablo final kapsamında eklenen ve eklenecek uçları özetler. Uygulanan uçların ayrıntılı istek/yanıt sözleşmeleri tablonun altında yer alır.

| Metot ve yol | Ne yapar | Kim |
| --- | --- | --- |
| `GET /api/requests` | Kendi taleplerimi listele (B11) | `requester` |
| `PATCH /api/requests/:id/status` | Talebi kapat ya da iptal et (B11) | `requester` (sahibi) |
| `PATCH /api/requests/:id/matches/:matchId` | Bağış yapıldı işaretle ve son bağış tarihini güncelle (M8) | `requester` (sahibi) |
| `GET /api/donors/me`, `PUT /api/donors/me` | Bağışçı profili (B5) | `donor` |
| `PATCH /api/donors/me/availability` | Müsaitlik anahtarı (B5) | `donor` |
| `GET /api/donors/me/matches` | Bağışçıya gelen talepler (B5) | `donor` |
| `GET /api/matches/respond?token=...&answer=accept\|decline` | E-postadaki butondan kabul / ret (imzalı token, giriş gerekmez, N4+N5) | Herkes (token ile) |
| `POST /api/matches/:id/respond` | Panelden kabul / ret (N4+N5) | `donor` (sahibi) |
| `GET /api/admin/users`, `GET /api/admin/requests`, `DELETE /api/admin/requests/:id`, `GET /api/admin/stats` | Yönetim (B13) | `admin` |

---

### `GET /api/requests/:id/matches/:matchId/route`

Talep sahibine, `accepted` veya `donated` durumundaki bağışçıdan hastaneye OSRM yol rotasını döner. Talep başka bir kullanıcıya aitse, eşleşme bu talebe ait değilse veya eşleşme uygun durumda değilse `404 NOT_FOUND` döner. Rota alınamazsa yanıt `200 OK` ve `{ "route": null }` olur.

**Yanıt — 200 OK (`RouteResponse`)**

```json
{
  "route": {
    "coordinates": [[37.055, 35.362], [37.0581, 35.3605], [37.0602, 35.3597]],
    "distanceKm": 1.8,
    "durationMin": 4
  }
}
```

Koordinatlar `[enlem, boylam]` sırasındadır. Mesafe kilometre cinsinden bir ondalığa, süre tam dakikaya yuvarlanır.

### `GET /api/requests`

Korumalı, yalnızca `requester` (B11). Oturumdaki talep edenin oluşturduğu tüm talepleri en yeniden en eskiye sıralı olarak döner.

**200**

```json
{
  "requests": [
    {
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
  ]
}
```

**Hatalar:** `401 UNAUTHORIZED`, `403 FORBIDDEN`

---

### `PATCH /api/requests/:id/status`

Korumalı, yalnızca talebin sahibi olan `requester` (B11). Açık bir talebi `fulfilled` (karşılandı) ya da `cancelled` (iptal edildi) olarak kapatır. Talep kapatılınca henüz yanıt vermemiş (`pending` ve `notified`) tüm eşleşmeler `expired` yapılır; kabul etmiş bağışçılar (`accepted`) durumunu korur.

Yalnızca `status: "open"` olan talepler kapatılabilir; zaten kapatılmış (`fulfilled`, `cancelled`, `expired`) bir talep için `409 INVALID_STATUS` döner. Başkasının talebini kapatmaya çalışmak veya olmayan talep `404 NOT_FOUND` döner.

**İstek**

```json
{
  "status": "fulfilled"
}
```

| Alan | Tip | Kural |
| --- | --- | --- |
| `status` | metin | Zorunlu, `"fulfilled"` ya da `"cancelled"` |

**200**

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
    "status": "fulfilled",
    "searchRadiusKm": 10,
    "matchCount": 6,
    "createdAt": "2026-10-25T14:30:00.000Z",
    "expiresAt": "2026-10-27T14:30:00.000Z"
  }
}
```

**Hatalar:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 INVALID_STATUS`

---

### `PATCH /api/requests/:id/matches/:matchId`

Korumalı, yalnızca talebin sahibi olan `requester` (M8). Talebi kabul etmiş (`status: "accepted"`) bir bağışçı hastaneye gidip bağış yaptığında talep eden bu eşleşmeyi `donated` olarak işaretler.

Sunucu tek bir veritabanı işleminde (`$transaction`):
1. Eşleşmeyi `donated` yapar (`respondedAt` korunur).
2. Bağışçının `lastDonationDate` alanını bugünün UTC tarihine çeker (X2 uygunluk kuralıyla bağışçı sonraki 90/120 gün boyunca yeni taleplerde çıkmaz).
3. Bu talepte `donated` sayısını sayar; `unitsNeeded` değerine ulaşıldıysa talebi `fulfilled` yapar ve kalan `pending`/`notified` eşleşmeleri `expired` olarak kapatır.

**İstek**

```json
{
  "status": "donated"
}
```

| Alan | Tip | Kural |
| --- | --- | --- |
| `status` | metin | Zorunlu, yalnızca `"donated"` |

**200**

```json
{
  "match": {
    "id": "cm4k3a1c90009ld8i9j0k1l2",
    "rank": 1,
    "status": "donated",
    "notifiedAt": "2026-10-25T14:30:02.000Z",
    "distanceKm": 2.4,
    "roadDistanceKm": 3.1,
    "roadDurationMin": 7,
    "distanceSource": "osrm",
    "score": 0.912,
    "donor": {
      "id": "cm4k2x9v00003ld8a1b2c3d4",
      "name": "Ayşe Yılmaz",
      "bloodType": "O_NEG",
      "latitude": 37.0017,
      "longitude": 35.3289,
      "phone": "+905551112233"
    }
  }
}
```

**Hatalar:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND` (talep/eşleşme yok ya da başka talep edene ait), `409 INVALID_STATUS` (eşleşme `accepted` durumunda değil)

---

### `GET /api/donors/me`

Korumalı, yalnızca `donor`. Oturumdaki bağışçının kullanıcı ve profil bilgilerini döner.

**200**

```json
{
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

**Hatalar:** `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`

---

### `PUT /api/donors/me`

Korumalı, yalnızca `donor`. Bağışçının profil alanlarını kısmi olarak günceller. Tüm alanlar isteğe bağlıdır ancak en az bir alan gönderilmelidir. Sözleşmede olmayan alanlar (örn. `email`, `role`, `isAvailable`) kabul edilmez.

**İstek**

```json
{
  "name": "Ayşe Kaya",
  "phone": "+905559998877",
  "bloodType": "O_POS",
  "latitude": 37.0125,
  "longitude": 35.3412,
  "gender": "female",
  "birthDate": "1999-04-12",
  "lastDonationDate": "2026-08-15"
}
```

| Alan | Tip | Kural |
| --- | --- | --- |
| `name` | metin | İsteğe bağlı, 2–100 karakter |
| `phone` | metin | İsteğe bağlı; gönderildiğinde geçerli Türkiye cep telefonu olmalı ve `+905XXXXXXXXX` biçimine dönüştürülür (B18) |
| `bloodType` | `BloodType` | İsteğe bağlı |
| `latitude` | sayı | İsteğe bağlı, −90…90 |
| `longitude` | sayı | İsteğe bağlı, −180…180 |
| `gender` | `Gender` \| `null` | İsteğe bağlı |
| `birthDate` | tarih (`YYYY-MM-DD`) \| `null` | İsteğe bağlı |
| `lastDonationDate` | tarih (`YYYY-MM-DD`) \| `null` | İsteğe bağlı |

**200**: Güncellenmiş kullanıcı ve bağışçı profili (`GET /api/donors/me` ile aynı `{ "user": { ... } }` biçiminde).

**Hatalar:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`

---

### `PATCH /api/donors/me/availability`

Korumalı, yalnızca `donor`. Bağışçının müsaitlik durumunu (`isAvailable`) açar veya kapatır. `false` yapılan bağışçı yeni açılan kan taleplerinde eşleşmez.

**İstek**

```json
{ "isAvailable": false }
```

| Alan | Tip | Kural |
| --- | --- | --- |
| `isAvailable` | boolean | Zorunlu (`true` ya da `false`) |

**200**: Güncellenmiş kullanıcı ve bağışçı profili (`GET /api/donors/me` ile aynı `{ "user": { ... } }` biçiminde).

**Hatalar:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`

---

### `GET /api/donors/me/matches`

Korumalı, yalnızca `donor`. Bağışçıya bildirim gitmiş (`notified`, `accepted`, `declined`, `donated`) eşleşmeleri `notifiedAt` azalan sırada (en yeni önce) döner. `pending` ve `expired` eşleşmeler listelenmez. Talep edenin adı, e-postası ve telefonu bu yanıtta yer almaz.

**200**

```json
{
  "matches": [
    {
      "id": "cm4k3a1c90009ld8i9j0k1l2",
      "status": "notified",
      "rank": 1,
      "distanceKm": 2.4,
      "roadDistanceKm": 3.1,
      "notifiedAt": "2026-10-25T14:30:02.000Z",
      "request": {
        "id": "cm4k3a1b20007ld8e5f6g7h8",
        "patientBloodType": "A_POS",
        "unitsNeeded": 2,
        "hospitalName": "Balcalı Hastanesi",
        "latitude": 37.0602,
        "longitude": 35.3597,
        "urgency": "critical",
        "status": "open",
        "createdAt": "2026-10-25T14:30:00.000Z",
        "expiresAt": "2026-10-27T14:30:00.000Z"
      }
    }
  ]
}
```

**Hatalar:** `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`

---

### `GET /api/matches/respond`

Korumasız (e-postadaki imzalı tek eşleşme token'ı ile çalışır, N4+N5). Bağışçı e-postadaki "Bağış yapabilirim" (`accept`) veya "Bu sefer yapamam" (`decline`) butonuna tıkladığında çağrılır.

E-posta güvenlik tarayıcılarının (örn. kurumsal Outlook / Defender Safe Links) bağlantıları önceden açarak bağışçının haberi olmadan durum değiştirmesini önlemek için **bu `GET` ucu veritabanında hiçbir değişiklik yapmaz**. Token ve eşleşme durumu salt-okunur doğrulanır:

- Geçerli ve yanıt bekleyen (`notified`) bir eşleşmeyse frontend onay sayfasına `302 Found` yönlendirir: `APP_URL/respond/confirm?token=...&answer=...&hospital=...`
- Geçersiz, süresi dolmuş ya da zaten yanıtlanmışsa doğrudan sonuç sayfasına `302 Found` yönlendirir: `APP_URL/respond?result=...` (`already`, `expired` veya `invalid`).

**Sorgu parametreleri**

| Parametre | Tip | Kural |
| --- | --- | --- |
| `token` | metin | Zorunlu, eşleşmeye özel imzalı JWT (`purpose: "match-response"`, süresi talebin `expiresAt` zamanına kadar). Giriş token'ı olarak kullanılamaz |
| `answer` | `accept` \| `decline` | Zorunlu |

---

### `POST /api/matches/respond`

Korumasız (imzalı tek eşleşme token'ı ile çalışır). Frontend `/respond/confirm` onay sayfasındaki butona basıldığında çağrılır ve gerçek durum değişikliğini (`respondToMatch`) uygular.

**İstek**

```json
{
  "token": "<imzalı-match-response-jwt>",
  "answer": "accept"
}
```

| Alan | Tip | Kural |
| --- | --- | --- |
| `token` | metin | Zorunlu, imzalı eşleşme yanıt JWT'si |
| `answer` | `accept` \| `decline` | Zorunlu |

**200**

```json
{
  "result": "accepted",
  "hospitalName": "Balcalı Hastanesi",
  "match": {
    "id": "cm4k3a1c90009ld8i9j0k1l2",
    "status": "accepted",
    "respondedAt": "2026-10-25T14:35:00.000Z"
  },
  "request": {
    "id": "cm4k3a1b20007ld8e5f6g7h8",
    "hospitalName": "Balcalı Hastanesi",
    "patientBloodType": "A_POS",
    "unitsNeeded": 2,
    "urgency": "critical",
    "status": "open",
    "expiresAt": "2026-10-27T14:30:00.000Z"
  }
}
```

| `result` | Ne zaman | Ek alanlar |
| --- | --- | --- |
| `accepted` | Eşleşme `notified` → `accepted` oldu, `respondedAt` doldu | `hospitalName`, `match`, `request` |
| `declined` | Eşleşme `notified` → `declined` oldu, `respondedAt` doldu | `hospitalName`, `match`, `request` |
| `already` | Eşleşmeye daha önce yanıt verilmiş (durum değiştirilmez) | – |
| `expired` | Token süresi dolmuş, talep `open` değil ya da talebin süresi dolmuş | – |
| `invalid` | Token imzası geçersiz, `purpose` uyumsuz ya da eşleşme bulunamadı | – |

Frontend alınan `result` (ve `accepted` ise `hospitalName`) bilgisiyle `/respond?result=...` sonuç sayfasına yönlendirir.

**Hatalar:** `400 VALIDATION_ERROR` (gövdede `token` eksik ya da `answer` geçersiz)

---

### `POST /api/matches/:id/respond`

Korumalı, yalnızca eşleşmenin sahibi olan `donor` (N4+N5). Bağışçı panelindeki butonlardan kabul / ret yanıtı göndermek için kullanılır. Yalnızca `notified` durumdaki eşleşmelere ve açık/süresi dolmamış taleplere yanıt verilebilir. Kabul sayısı `unitsNeeded`'a ulaşsa bile talep burada kapatılmaz (bağış tamamlanınca M8 kapatır).

**İstek**

```json
{ "answer": "accept" }
```

| Alan | Tip | Kural |
| --- | --- | --- |
| `answer` | `accept` \| `decline` | Zorunlu |

**200**

```json
{
  "match": {
    "id": "cm4k3a1c90009ld8i9j0k1l2",
    "status": "accepted",
    "respondedAt": "2026-10-25T14:35:00.000Z"
  },
  "request": {
    "id": "cm4k3a1b20007ld8e5f6g7h8",
    "hospitalName": "Balcalı Hastanesi",
    "patientBloodType": "A_POS",
    "unitsNeeded": 2,
    "urgency": "critical",
    "status": "open",
    "expiresAt": "2026-10-27T14:30:00.000Z"
  }
}
```

**Hatalar:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND` (eşleşme yok ya da başka bağışçıya ait), `409 INVALID_STATUS` (zaten yanıtlanmış ya da talep artık geçerli değil)

---

### Admin uçları (B13): ortak kurallar

- Hepsi korumalı, yalnızca `admin`. Token yoksa `401 UNAUTHORIZED`, başka rolde `403 FORBIDDEN`.
- Admin hesabı kayıt formundan açılamaz; seed oluşturur (`admin@seed.test`, şifre README'de).
- Listeler sayfalıdır. Sorgu parametreleri: `page` (varsayılan 1, en az 1), `limit` (varsayılan 20, 1–50). Hatalı ya da bilinmeyen parametre `400 VALIDATION_ERROR` döner, `details[].path` parametrenin adıdır.
- Sayfalı yanıt biçimi: `{ "items": [...], "total": 42, "page": 1, "pages": 3 }`. `total` süzgece uyan bütün kayıtların sayısı, `pages` = ⌈total / limit⌉ (liste boşsa 0). Son sayfadan sonrası hata değil, boş `items` döner.
- Sıralama: en yeni kayıt önce (`createdAt` azalan).

---

### `GET /api/admin/users`

Sorgu: `?page=&limit=&role=` (`role`: `donor` | `requester` | `admin`, isteğe bağlı).

**200**

```json
{
  "items": [
    {
      "id": "cm4k2x9v00003ld8a1b2c3d4",
      "name": "Ayşe Yılmaz",
      "email": "ayse@example.com",
      "phone": "+905551112233",
      "role": "donor",
      "createdAt": "2026-10-25T14:00:00.000Z",
      "donor": { "bloodType": "O_NEG", "isAvailable": true }
    }
  ],
  "total": 22,
  "page": 1,
  "pages": 2
}
```

`donor` yalnızca bağışçılarda dolu, diğer rollerde `null`. Şifre özeti hiçbir yanıtta yer almaz.

**Hatalar:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`

---

### `GET /api/admin/requests`

Sorgu: `?page=&limit=&status=` (`status`: `RequestStatus`, isteğe bağlı).

**200**: `items` içindeki her öğe `BloodRequestDto` biçimindedir (bkz. `POST /api/requests`), ek olarak talep edeni içerir:

```json
{
  "items": [
    {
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
      "expiresAt": "2026-10-27T14:30:00.000Z",
      "requester": { "id": "cm4k2x...", "name": "Demo Talep Eden", "email": "demo.talep@seed.test" }
    }
  ],
  "total": 1,
  "page": 1,
  "pages": 1
}
```

**Hatalar:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`

---

### `DELETE /api/admin/requests/:id`

Sahte ya da kötüye kullanılan talebi siler. Eşleşmeleri de silinir (cascade). Gönderilmiş e-postaların kayıtları (`notifications`) kalır, eşleşme bağlantıları boşalır.

**204**: Gövde yok.

**Hatalar:** `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND` (talep yok ya da zaten silinmiş)

---

### `GET /api/admin/stats`

Bütün sistemin anlık durumu. Sayımlarda her enum değeri (0 olsa da) yer alır.

**200**

```json
{
  "usersByRole": { "donor": 20, "requester": 1, "admin": 1 },
  "donorsByBloodType": { "A_POS": 4, "A_NEG": 2, "B_POS": 2, "B_NEG": 2, "AB_POS": 2, "AB_NEG": 2, "O_POS": 4, "O_NEG": 2 },
  "availableDonors": 18,
  "requestsByStatus": { "open": 3, "fulfilled": 1, "cancelled": 0, "expired": 2 },
  "matchesByStatus": { "pending": 6, "notified": 9, "accepted": 2, "declined": 1, "expired": 4, "donated": 1 },
  "acceptanceRate": 0.25,
  "emailSuccessRate": 0.92,
  "averageMatchDistanceKm": 6.4
}
```

| Alan | Hesap |
| --- | --- |
| `availableDonors` | `isAvailable = true` bağışçılar |
| `acceptanceRate` | (`accepted` + `donated` eşleşmeler) / bildirimi gitmiş (`notifiedAt` dolu) eşleşmeler. 0–1 arası; bildirim yoksa `null` |
| `emailSuccessRate` | `notifications` içinde `sent` / (`sent` + `failed`). 0–1 arası; gönderim yoksa `null` |
| `averageMatchDistanceKm` | Bütün eşleşmelerin kuş uçuşu mesafe (`distanceKm`) ortalaması, 1 basamak; eşleşme yoksa `null` |

Oranlar 0–1 arasıdır; yüzdeye arayüz çevirir.

**Hatalar:** `401 UNAUTHORIZED`, `403 FORBIDDEN`

---

## `shared/` paketindeki karşılıklar

Bu belgedeki gövdeler `shared/src/` içinde şu adlarla tanımlanır; frontend formları ve backend doğrulaması aynı şemayı kullanır.

| Şema | Kullanıldığı yer |
| --- | --- |
| `bloodTypeSchema`, `urgencySchema`, `roleSchema`, `genderSchema` ve etiket tabloları (`BLOOD_TYPE_LABELS` vb.) | Her yer |
| `registerSchema` | `POST /api/auth/register`, kayıt formu (F4) |
| `loginSchema` | `POST /api/auth/login`, giriş formu (F3) |
| `createRequestSchema` | `POST /api/requests`, talep oluştur formu (F6) |
| `updateDonorProfileSchema` | `PUT /api/donors/me`, bağışçı profili (B5, F5) |
| `updateAvailabilitySchema` | `PATCH /api/donors/me/availability`, müsaitlik anahtarı (B5, F5) |
| `respondMatchSchema`, `respondMatchQuerySchema` | `POST /api/matches/:id/respond` ve `GET /api/matches/respond` (N4+N5, F9) |
| `updateMatchStatusSchema` | `PATCH /api/requests/:id/matches/:matchId`, bağış yapıldı işareti (M8, F14) |
| `adminUsersQuerySchema`, `adminRequestsQuerySchema` | `GET /api/admin/users`, `GET /api/admin/requests` sorgu parametreleri (B13, F11) |
| `AuthResponse`, `MeResponse`, `UserDto`, `BloodRequestDto`, `MatchDto`, `MatchResponse`, `MatchesResponse`, `DonorMatchDto`, `DonorMatchesResponse`, `RespondMatchResponse`, `PaginatedResponse`, `AdminUserDto`, `AdminRequestDto`, `AdminStatsDto`, `ApiError` tipleri | Yanıt tipleri; frontend'in API istemcisi (F2) bunları kullanır |

## Veritabanına yansıyan eklemeler

Sözleşme, `docs/PROJE.md`'deki şemaya şu alanları ekler (B2'de Prisma şemasına yazılır):

| Tablo | Yeni alan | Neden |
| --- | --- | --- |
| `blood_requests` | `search_radius_km` | Haritadaki yarıçap dairesi ve `searchRadiusKm` |
| `matches` | `rank`, `road_distance_km`, `road_duration_min`, `distance_source` | Sıralı liste ve OSRM sonucu |

Talep durumlarından `matching` çıkarıldı: eşleştirme istek içinde bittiği için talep doğrudan `open` olarak kalır.
