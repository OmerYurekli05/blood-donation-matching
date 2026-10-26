# Görev Dağılımı

Ekipçe 17 Ekim 2026'da kararlaştırıldı, **19 Ekim'de vize kapsamı daraltıldı**: vize raporunda projenin tamamı yerine **somut, çalışan bir parça** gösterilecek. Bu yüzden vizede yalnızca ana akışın çekirdeği yapılır; gerisi finale kalır ve raporun "5. Future Improvements" bölümüne yazılır.

**25 Ekim kararı: kod bugün (25 Ekim akşamı) dondurulur**, 1 Kasım yerine. Vize yalnızca rapor olduğu için 26 Ekim – 8 Kasım rapora ayrıldı. Son gün, hocanın üç zorunlu gereksinimini ("harita API'si ile mesafe", "uyumluluk matrisine göre otomatik eşleştirme", "bildirim mekanizması") raporda tam gösterebilmek için herkese birer görev verildi (bkz. [Son görevler](#son-görevler-25-ekim)). Finale bırakılan sonuç haritası (H2) da 25 Ekim'de yetişti ve vizeye girdi.

**Durum (26 Ekim):** ✅ işaretli görevler `main`'e birleşti. Tamamlanan: B8, B2, B1, B9, B3, M6, B6, B7 (Ömer) · F1, F2, F4, F6, F7, H3 (Deniz) · M1, M2, M4, H1, H2, M5 (Eda) · T1, M3, N1, N3 (Barış). 25 Ekim'de birleşenler: N3 (#28, Barış), M5 ve H2 (#29, Eda); F6 (#30, Deniz) 26 Ekim gecesi birleşti. Vize kodu tamam; kalan tek iş T2 (Ömer, uçtan uca deneme ve rapor için ekran görüntüleri).

Saatler kaba tahmindir. 19 Ekim'de iş yükü eşitlensin diye **M3 Eda'dan Barış'a geçti** (zorluk payları Deniz %35, Eda %34, Barış %31). Yüzde, görevin vize toplamı (57,5 saat, tamamlananlar dahil) içindeki payıdır. Rapor yazımı bu hesaba dahil değildir (bkz. [Rapor](#rapor)).

## Ekip

| Kişi | GitHub | Branch | Alan | Vize yükü |
| --- | --- | --- | --- | --- |
| Ömer | [OmerYurekli05](https://github.com/OmerYurekli05) | `omer` | Backend ve veritabanı | 18 sa · %31 (tamamlandı) |
| Deniz | [denizsevdi](https://github.com/denizsevdi) | `deniz` | Frontend | 13 sa · %23 (tamamlandı) |
| Eda | [edabassbayan](https://github.com/edabassbayan) | `eda` | Eşleştirme motoru ve harita | 12,5 sa · %22 (tamamlandı) |
| Barış | [barisay0](https://github.com/barisay0) | `baris` | Testler, yarıçap genişletme, e-posta, otomatik bildirim | 13,5 sa · %23 (tamamlandı; F6 ve T2 25 Ekim'de devredildi) |

## Son görevler (25 Ekim)

Kod dondurmadan önceki son iş. Herkese bir görev; her biri bir zorunlu gereksinimi ya da akışın bir adımını raporda gösterilebilir kılar. Görev tanımları kişilere ayrı dosya olarak verildi (dosya adları, fonksiyon imzaları, testler, "bitti" ölçütleri).

| Kişi | Kod | Görev | Raporda karşıladığı | Son tarih | Saat |
| --- | --- | --- | --- | --- | --- |
| Eda | M5 | OSRM yol mesafesi: en yakın 5 aday için tek "table" isteği, 3 sn zaman aşımı, olmazsa Haversine; 5 aday yol mesafesine göre yeniden sıralanır | "Harita API'si ile mesafe" | ✅ | 2 |
| Barış | N3 | Eşleşen bağışçılara otomatik e-posta (sade hali): en iyi K = 3 × ünite bağışçıya Ethereal üzerinden, `notifications` kaydı, `notifiedAt` | "Bildirim mekanizması" | ✅ | 2 |
| Deniz | F6 | Talep oluştur formu → `POST /api/requests` → talep detayına geçiş (F4 ile aynı yapı) | Akışın "talep oluşturulur" adımı | ✅ | 2 |
| Ömer | T2 | PR incelemeleri, çakışmaların çözülmesi, uçtan uca deneme ve rapor için numaralı ekran görüntüleri | Bölüm 4'ün şekilleri | Devam ediyor | 2 |

- F6, 24 Ekim'de Barış'taydı; 25 Ekim'de Deniz'e geçti (kayıt formunu o yazdığı için). T2 Barış'tan Ömer'e geçti.
- M5 ve N3 final listesindeydi; gereksinimleri raporda tam göstermek için vizeye alındı.
- Eda (M5) ve Barış (N3) aynı fonksiyona (`createRequest`) ve aynı test dosyasına dokunur; çakışmayı Ömer çözer. Deniz yalnızca frontend'de çalışır.
- Yetişmeyen iş raporun "5. Future Improvements" bölümüne yazılır.

## Vize hedefi

Raporun "Mevcut durum" bölümüne ekran görüntüsü alınacak **tek bir akış**:

> Bağışçı kayıt formundan kaydolur ve haritadan konumunu seçer → talep oluşturma formundan acil kan talebi girilir → sistem **uyumluluk matrisine göre** uyumlu bağışçıları bulur, **Haversine** ile süzer, yarıçapı genişleterek arar, en yakın 5 aday için **OSRM'den yol mesafesi** alır ve sıralar → eşleşen bağışçılara **otomatik e-posta** gider → talep sayfasında **sonuç haritası** ve **mesafeye göre sıralı liste** (yol mesafesi ve süresiyle) görünür.

Ek olarak: eşleştirme algoritmasının **birim testleri geçiyor**.

"Talep sayfasında harita" (H2) 25 Ekim'de bu akıştan çıkarılmıştı ama aynı gün yetişti; raporda talep sayfasındaki sonuç haritası gösterilir.

### Vizede bilerek yapılmayanlar

| Konu | Vizede | Finalde |
| --- | --- | --- |
| Giriş / oturum | **Yok.** Bağışçı kaydı var; talep oluşturma ve talep sayfası giriş istemeden çalışır. Talepler seed'deki "demo talep eden" hesabına yazılır. | Giriş, JWT, rol kontrolü, "talebimi sadece ben görürüm" kuralı |
| E-posta | Eşleşen en iyi K bağışçıya otomatik gönderim (Ethereal deneme kutusu), `notifications` kaydı | Gerçek SMTP, e-postadan kabul/ret, çok dalgalı bildirim |
| Mesafe | Haversine ile süzme + en yakın 5 aday için OSRM yol mesafesi | – |
| Sonuç haritası | Talep (kırmızı), bağışçılar (mavi), yarıçap dairesi (H2, vizede uygulandı) | – |

[docs/API.md](API.md) değişmedi; vizede yalnızca bir kısmı ve giriş kontrolü olmadan uygulanır.

---

## Öncelik sistemi

**Son tarih:** Görevin bitip PR'ının açılmış olması gereken gün. Ara tarihler, başkalarının beklediği işler içindir.

**Puan (1–10):** Görevin vize demosu için ne kadar kritik olduğu.

| Puan | Anlamı |
| --- | --- |
| **9–10** | Kritik yol. Bu bitmeden başka işler başlayamaz ya da demo hiç çalışmaz. **Önce bunlar.** |
| **7–8** | Ana akışın parçası. Eksik olursa demoda bir adım kopuk kalır. |
| **4–6** | Gerekli ama sadeleştirilebilir. Geride kalınırsa **ilk kesilecekler bunlar.** |

**Önce bitmeli:** Bu göreve başlamak (ya da main'e birleştirmek) için hazır olması gereken görevler.

---

## Geçiş kuralları

1. **Frontend iskeleti (F1) main'e girmeden** hiçbir sayfa PR'ı açılmaz. Herkes aynı iskeletin üstüne yazar.
2. **Eşleştirme testleri (T1) koddan önce yazılır.** Barış, `CLAUDE.md`'deki uyumluluk tablosundan ve formüllerden testleri yazar. Eda'nın uyumluluk matrisi (M1) bu testlerin 8 kan grubu kısmını geçmeden `findMatches`'e (M4) geçilmez.
3. **Haversine (M2) bilinen bir mesafeyle doğrulanır.** Örnek: Adana merkez (36.9914, 35.3308) ile Mersin merkez (36.8121, 34.6415) arası kuş uçuşu ~64,5 km çıkmalı.
4. **`findMatches` (M4) bütün testleri (T1) geçmeden** backend'e bağlanmaz (B7).
5. **Harita bileşeni (H1) main'e girene kadar** kayıt (F4) ve talep oluştur (F6) sayfalarında konum için geçici olarak elle enlem/boylam kutusu kullanılır, sonra bileşenle değiştirilir.
6. **Backend uçları hazır olana kadar** sayfalar `@bdm/shared` içindeki tiplerle sahte veriyle yazılır; uç hazır olunca gerçek isteğe geçilir.
7. **Veritabanı şemasını sadece Ömer değiştirir.** Yeni alan ya da tablo lazımsa ona yazılır.
8. **25 Ekim akşamı:** Herkes işini PR olarak açmış olur ve kod dondurulur. Yetişmeyen iş raporda "gelecek plan"a (Bölüm 5) yazılır.

---

## Bağımlılık haritası

Ok yönü "önce bunun bitmesi gerekir" demektir.

```mermaid
flowchart LR
  subgraph D["Tamamlandı"]
    B8[B8 API sözleşmesi]
    B1[B1 Express iskeleti + shared]
    B9[B9 Docker]
    B2[B2 Prisma şeması]
    B3[B3 Bağışçı kayıt ucu]
    M6[M6 Seed verisi]
    F1[F1 Frontend iskeleti]
    M1[M1 Uyumluluk matrisi]
    M2[M2 Haversine]
    M3[M3 Yarıçap genişletme]
    T1[T1 Eşleştirme testleri]
    M4[M4 findMatches]
    H1[H1 Konum seçme bileşeni]
    N1[N1 E-posta servisi]
    B6[B6 Talep uçları]
    B7[B7 Eşleştirmeyi talebe bağlama]
    F2[F2 API istemcisi]
    F4[F4 Bağışçı kayıt sayfası]
    F7[F7 Talep detayı sayfası]
    H3[H3 Sıralı bağışçı listesi]
  end
  subgraph W["25 Ekim (kod dondurmadan önce)"]
    M5[M5 OSRM yol mesafesi]
    N3[N3 Otomatik e-posta]
    F6[F6 Talep oluştur]
    T2[T2 Uçtan uca demo]
  end
  subgraph FIN["Finale kaldı"]
    H2[H2 Sonuç haritası]
  end

  B1 --> B3
  B2 --> B3
  B2 --> M6
  F1 --> F2
  F1 --> H1
  M2 --> M3
  M1 --> M4
  M3 --> M4
  T1 --> M4
  F2 --> F4
  H1 --> F4
  B3 --> F4
  F2 --> F6
  H1 --> F6
  B3 --> B6
  M6 --> B6
  B6 --> B7
  M4 --> B7
  B6 --> F6
  F2 --> F7
  B7 --> F7
  F7 --> H3
  B7 --> M5
  B7 --> N3
  N1 --> N3
  H1 --> H2
  H2 --> F7
  M5 --> T2
  N3 --> T2
  F6 --> T2
```

---

## Ömer: Backend ve veritabanı (18 sa)

| Kod | Görev | Ayrıntı | Puan | Önce bitmeli | Son tarih | Saat | Pay |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B8 | API sözleşmesi | [docs/API.md](API.md) | **10** | – | ✅ | 1 | %1,7 |
| B2 | Prisma şeması ve migration | 5 tablo, `npm run db:setup` | **10** | – | ✅ | 3 | %5,2 |
| B1 | Express iskeleti ve `shared/` | Workspaces, hata biçimi, ortak şemalar | **9** | – | ✅ | 3 | %5,2 |
| B9 | Docker ve ortam dosyaları | `docker-compose.yml`, `.env.example`, README | 4 | – | ✅ | 0,5 | %0,9 |
| B3 | Bağışçı kayıt ucu | `POST /api/auth/register` (sözleşmedeki gövde), bcryptjs ile şifre, yanıtta token. Giriş ve rol kontrolü finalde. | **9** | B1, B2 | ✅ | 2,5 | %4,3 |
| M6 | Seed verisi | Adana çevresinde 20 bağışçı (her kan grubundan) + 1 "demo talep eden" hesabı. `npm run db:seed` | 8 | B2 | ✅ | 1 | %1,7 |
| B6 | Talep uç noktaları | `POST /api/requests` ve `GET /api/requests/:id`, vizede girişsiz; talep demo hesabına yazılır | **9** | B3, M6 | ✅ | 3 | %5,2 |
| B7 | Eşleştirmeyi talebe bağlama | Talep oluşunca `findMatches` çağrılır, sonuç `matches`'e yazılır; `GET /api/requests/:id/matches` | **10** | B6, M4 | ✅ | 4 | %7,0 |
| T2 | Uçtan uca demo ve ekran görüntüleri (25 Ekim'de Barış'tan geçti) | PR incelemeleri, çakışmaların çözülmesi; kayıt → talep → liste → e-posta akışını baştan sona deneme; rapor için numaralı ekran görüntüleri | 7 | M5, N3, F6 | Devam ediyor | 2 | – |

## Deniz: Frontend (13 sa)

| Kod | Görev | Ayrıntı | Puan | Önce bitmeli | Son tarih | Saat | Pay |
| --- | --- | --- | --- | --- | --- | --- | --- |
| F1 | Frontend iskeleti | Vite + React + TypeScript + Tailwind + shadcn/ui + React Router (kütüphane modu), sayfa düzeni, üst menü; workspace'e ekleme | **10** | – | ✅ | 3 | %5,2 |
| F2 | API istemcisi | Axios + TanStack Query, `/api` proxy'si, hata mesajını gösterme. Oturum (AuthContext) finalde. | 8 | F1 | ✅ | 2 | %3,5 |
| F4 | Bağışçı kayıt sayfası | Ad, e-posta, şifre, kan grubu, haritadan konum → `POST /api/auth/register` | **9** | F2, H1, B3 | ✅ | 4 | %7,0 |
| F7 | Talep detayı sayfası | Talep bilgileri, liste (H3) ve sonuç haritası (H2, 25 Ekim'de yerleşti) | **9** | F2, B7 | ✅ | 2 | %3,5 |
| H3 | Sıralı bağışçı listesi | Talep detayında sıra, ad, kan grubu, mesafe (yol mesafesi ve süresi doluysa onlar da) | 6 | F7 | ✅ | 2 | %3,5 |
| F6 | Talep oluştur sayfası (25 Ekim'de Barış'tan geçti) | Kan grubu, ünite, hastane, aciliyet, haritadan konum → `POST /api/requests` → talep detayına geçiş | **9** | F2, H1, B6 | ✅ | 2 | – |

## Eda: Eşleştirme motoru ve harita (12,5 sa)

| Kod | Görev | Ayrıntı | Puan | Önce bitmeli | Son tarih | Saat | Pay |
| --- | --- | --- | --- | --- | --- | --- | --- |
| M1 | Kan grubu uyumluluk matrisi | `COMPATIBILITY` ve `getCompatibleDonorTypes()` (`backend/src/services/matching/compatibility.ts`, kan grubu tipi `@bdm/shared`'den) | **10** | – | ✅ | 1,5 | %2,6 |
| M2 | Haversine mesafe | İki koordinat arası km (`calculateDistance`) | 8 | – | ✅ | 1 | %1,7 |
| M4 | `findMatches` ana fonksiyonu | Uyumluluk + müsaitlik süzgeci, mesafe, Barış'ın M3'üyle yarıçap, sıralama; veritabanından bağımsız saf fonksiyon. M3 gelmeden sabit 50 km ile başlanabilir. | **10** | M1, M3, T1 | ✅ | 2 | %3,5 |
| H1 | Haritadan konum seçme | Leaflet bileşeni: tıkla, işaret koy, koordinatı forma ver | **9** | F1 | ✅ | 4 | %7,0 |
| H2 | Sonuç haritası | Talep (kırmızı), bağışçılar (mavi), yarıçap dairesi; F7'ye yerleşim | **9** | H1 | ✅ | 4 | %7,0 |
| M5 | OSRM yol mesafesi (finalden vizeye alındı) | En yakın 5 aday için OSRM "table" servisinden yol mesafesi ve süresi, 3 sn zaman aşımı, olmazsa Haversine; 5 aday yol mesafesine göre yeniden sıralanır. **"Harita API'si ile mesafe" gereksinimi** | **10** | B7 | ✅ | 2 | – |

> M1, M2 ve M4 Express'e ve veritabanına bağlı değil; Eda kimseyi beklemeden başlayabilir.

## Barış: Testler, yarıçap genişletme, e-posta ve talep oluşturma (13,5 sa)

| Kod | Görev | Ayrıntı | Puan | Önce bitmeli | Son tarih | Saat | Pay |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | Eşleştirme birim testleri | Vitest: 8 kan grubu, Haversine doğruluğu, yarıçap. **Koddan önce**, `CLAUDE.md`'deki tablodan yazılır. | **9** | – | ✅ | 2,5 | %4,3 |
| M3 | Yarıçap genişletme | 5 → 10 → 25 → 50 km, K = 3 × ünite. `backend/src/services/matching/radius.ts` içinde saf fonksiyon; T1'deki yarıçap testlerini geçer. Eda'nın M4'ü bunu kullanır. | 6 | M2 (ya da Haversine'in imzası) | ✅ | 2 | %3,5 |
| N1 | E-posta servisi | Nodemailer; Ethereal deneme kutusuna örnek "acil kan talebi" e-postası (kan grubu, hastane, aciliyet); rapor için ekran görüntüsü | 7 | B1 | ✅ | 3 | %5,2 |
| ~~F6~~ | ~~Talep oluştur sayfası~~ | 25 Ekim'de Deniz'e geçti | | | | | |
| ~~T2~~ | ~~Uçtan uca demo ve ekran görüntüleri~~ | 25 Ekim'de Ömer'e geçti | | | | | |
| N3 | Eşleşenlere otomatik e-posta, sade hali (finalden vizeye alındı) | Talep oluşunca en iyi K = 3 × ünite bağışçıya e-posta (Ethereal), `notifications` kaydı (`sent` / `failed`), `notifiedAt`; e-posta hatası talebi bozmaz. **"Bildirim mekanizması" gereksinimi** | **10** | N1, B7 | ✅ | 2 | %3,5 |

> Barış'ın ilk işi: GitHub davetini kabul etmek (süresi 23 Ekim'de doluyor).

---

## Günlük sıralama özeti

| Tarih | Ömer | Deniz | Eda | Barış |
| --- | --- | --- | --- | --- |
| **20 Ekim (Sal)** | B3 ✅, M6 ✅ | **F1** ✅ | M1 ✅, M2 ✅ | T1 ✅ |
| **21 Ekim (Çar)** | B6 ✅ | F2 | H1, M4 | M3 ✅, N1 |
| **22 Ekim (Per)** | B7 ✅ | F2, F4 | **H1** ✅, M4 ✅ | **N1** ✅ |
| **23 Ekim (Cum)** | PR incelemesi | **F2** ✅, **F4** ✅ | H2 | F6 |
| **24 Ekim (Cmt)** | PR incelemesi | F7, H3 ✅ | **H2** | **F6**, T2 |
| **25 Ekim (Paz) akşamı** | **T2**, PR incelemeleri | **F6** ✅ (26 Ekim gecesi), F7 ✅, H3 ✅ | **M5** ✅, H2 ✅ | **N3** ✅ |
| **25 Ekim akşamı** | Herkesin işi PR'da ve birleşmiş; **kod dondurulur** | | | |
| **26 Ekim – 8 Kasım** | Rapor (bkz. [Rapor](#rapor)); kodda yalnızca rapor için zorunlu hata düzeltmesi | | | |
| **9 Kasım** | Vize raporu teslim | | | |

Kalın yazılanlar o gün **bitmesi** gereken görevlerdir.

---

## Final sunumuna kalanlar

Vizeden sonra yapılacaklar. Kişiler **öneridir**, vize sonrası yeniden konuşulacak.

| Sıra | Görev | Ayrıntı | Saat | Önerilen kişi |
| --- | --- | --- | --- | --- |
| 1 | Giriş, JWT ve rol kontrolü (B3'ün kalanı) | `POST /api/auth/login`, `GET /api/auth/me`, korumalı uçlar, talep eden kaydı | 3 | Ömer |
| 2 | Oturum ve giriş sayfası (F2'nin kalanı + F3) | AuthContext, korumalı sayfalar, giriş formu | 4 | Deniz |
| 3 | Taleplerin sahibine kapatılması | Talepler gerçek kullanıcıya yazılır, başkasının talebi 404 | 1 | Ömer |
| 4 | Sonuç haritasının cilası | H2 25 Ekim'de vizede yapıldı (#29). Kalan: mavi işaretlerde sıra numarası görünmüyor; harita her yeniden çizimde yakınlaştırmayı sıfırlıyor | 1 | Eda |
| 5 | Gerçek SMTP ile gönderim | Ethereal yerine Gmail SMTP (uygulama şifresi); N3'ün sade hali 25 Ekim'de vizede yapıldı | 1 | Barış |
| 6 | N4 + N5 E-postadan kabul / ret | İmzalı link, kabul/ret uçları, sonuç sayfası | 6,5 | Barış |
| 7 | Bağışçı paneli (B5 + F5 + F9) | Profil, müsaitlik anahtarı, gelen talepler | 8 | Ömer + Deniz + Barış |
| 8 | Taleplerim ve talep durumu yönetimi | Liste, kapat/iptal, `fulfilled` / `expired` | 4 | Ömer + Deniz |
| 9 | X2 Ağırlıklı puanlama ve uygunluk kuralları | Mesafe + tam grup + yanıt oranı; 90/120 gün, yaş 18–65 | 4 | Eda |
| 10 | Çok dalgalı bildirim | 15/30/60 dk bekleme, sıradaki bağışçılar | 6 | Eda + Barış |
| 11 | Gizlilik kuralı | Kabul edilene kadar telefon gizli, konum ~500 m'ye yuvarlanmış | 2 | Ömer |
| 12 | X1 Adresten konum bulma | Nominatim vekil ucu ve arama kutusu | 3 | Ömer |
| 13 | F8 Mobil uyum, ana sayfa | Tailwind kırılma noktaları, tanıtım sayfası | 6 | Deniz |
| 14 | Admin paneli | Kullanıcı/talep tabloları, sahte talep silme, istatistikler | 10 | Ömer + Deniz |
| 15 | Push bildirimi, canlı durum | Firebase Cloud Messaging, Socket.IO | 11 | Barış + Ömer |
| 16 | X3 İnternette yayına alma | Render veya Railway | 3 | Ömer |
| 17 | Hata düzeltme, test, cila | Genel | ~8 | Herkes |

---

## Rapor

Rapor yükü iş dağılımına sayılmaz, herkes kendi alanını yazar. Şablon: CEN317 Interim Report (İngilizce). Vizede bilerek yapılmayanlar (giriş, e-postadan kabul/ret, bağışçı paneli) "5. Future Improvements" bölümünde **plan olarak** anlatılır. Hocanın üç zorunlu gereksinimi Bölüm 4'te ekran görüntüsü, kod eki ve test çıktısıyla gösterilir.

| Bölüm | Kim |
| --- | --- |
| Abstract, 1. Project Introduction | Ortak (Barış toparlar) |
| 2. Relevant Studies and Literature Review | Eda (algoritmalar ağırlıklı), herkes 1–2 kaynak ekler |
| 3. Project Materials | Herkes kendi alanının alt bölümünü yazar |
| 4. Current State of the Project | Herkes kendi ekran görüntüleri ve açıklaması |
| 5. Future Improvements | Ortak, yukarıdaki "Final sunumuna kalanlar" tablosundan |
| About the Authors and Author Contributions | Herkes kendi paragrafı |
| Appendices (kod ekleri, klasör yapısı) | Herkes kendi kod parçası |
| Birleştirme, format, kaynakça (APA 7), içindekiler, şekil/tablo numaraları | Barış |
