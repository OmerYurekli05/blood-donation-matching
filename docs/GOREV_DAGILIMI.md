# Görev Dağılımı

Ekipçe 17 Ekim 2026'da kararlaştırıldı, **19 Ekim'de vize kapsamı daraltıldı**: vize raporunda projenin tamamı yerine **somut, çalışan bir parça** gösterilecek. Bu yüzden vizede yalnızca ana akışın çekirdeği yapılır; gerisi finale kalır ve raporun "5. Future Improvements" bölümüne yazılır.

**25 Ekim kararı: kod bugün (25 Ekim akşamı) dondurulur**, 1 Kasım yerine. Vize yalnızca rapor olduğu için 26 Ekim – 8 Kasım rapora ayrıldı. Son gün, hocanın üç zorunlu gereksinimini ("harita API'si ile mesafe", "uyumluluk matrisine göre otomatik eşleştirme", "bildirim mekanizması") raporda tam gösterebilmek için herkese birer görev verildi (bkz. [Son görevler](#son-görevler-25-ekim)). Finale bırakılan sonuç haritası (H2) da 25 Ekim'de yetişti ve vizeye girdi.

**Vize durumu (12 Aralık):** ✅ işaretli görevler tamamlandı, kod değişiklikleri `main`'e birleşti. Tamamlanan: B8, B2, B1, B9, B3, M6, B6, B7, T2 (Ömer) · F1, F2, F4, F6, F7, H3 (Deniz) · M1, M2, M4, H1, H2, M5 (Eda) · T1, M3, N1, N3 (Barış). 25 Ekim'de birleşenler: N3 (#28, Barış), M5 ve H2 (#29, Eda); F6 (#30, Deniz) 26 Ekim gecesi birleşti. T2 tamamlandı; vize raporu 15 Kasım'da teslim edildi.

**Final (12 Aralık durumu):** Bütün final issue'ları kapandı ve değişiklikleri 6 Aralık 2026'da `main`'e birleşti. Açık issue veya PR yok. C1: CI açıldı, 12 Aralık 2026. Yalnızca X3 yayını kaldı: 14 Aralık 2026'da yayına alınacak; adres https://blood-donation-49.onrender.com. Ayrıntı: [Final görevleri](#final-görevleri-15-kasım).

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

| Kişi | Kod | Görev | Raporda karşıladığı | Durum | Saat |
| --- | --- | --- | --- | --- | --- |
| Eda | M5 | OSRM yol mesafesi: en yakın 5 aday için tek "table" isteği, 3 sn zaman aşımı, olmazsa Haversine; 5 aday yol mesafesine göre yeniden sıralanır | "Harita API'si ile mesafe" | ✅ | 2 |
| Barış | N3 | Eşleşen bağışçılara otomatik e-posta (sade hali): en iyi K = 3 × ünite bağışçıya Ethereal üzerinden, `notifications` kaydı, `notifiedAt` | "Bildirim mekanizması" | ✅ | 2 |
| Deniz | F6 | Talep oluştur formu → `POST /api/requests` → talep detayına geçiş (F4 ile aynı yapı) | Akışın "talep oluşturulur" adımı | ✅ | 2 |
| Ömer | T2 | PR incelemeleri, çakışmaların çözülmesi, uçtan uca deneme ve rapor için numaralı ekran görüntüleri | Bölüm 4'ün şekilleri | ✅ | 2 |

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
  subgraph W["Tamamlandı (vize son görevleri)"]
    M5[M5 OSRM yol mesafesi]
    N3[N3 Otomatik e-posta]
    F6[F6 Talep oluştur]
    T2[T2 Uçtan uca demo]
  end
  subgraph FIN["Tamamlandı (25 Ekim)"]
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

| Kod | Görev | Ayrıntı | Puan | Önce bitmeli | Durum | Saat | Pay |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B8 | API sözleşmesi | [docs/API.md](API.md) | **10** | – | ✅ | 1 | %1,7 |
| B2 | Prisma şeması ve migration | 5 tablo, `npm run db:setup` | **10** | – | ✅ | 3 | %5,2 |
| B1 | Express iskeleti ve `shared/` | Workspaces, hata biçimi, ortak şemalar | **9** | – | ✅ | 3 | %5,2 |
| B9 | Docker ve ortam dosyaları | `docker-compose.yml`, `.env.example`, README | 4 | – | ✅ | 0,5 | %0,9 |
| B3 | Bağışçı kayıt ucu | `POST /api/auth/register` (sözleşmedeki gövde), bcryptjs ile şifre, yanıtta token. Giriş ve rol kontrolü finalde. | **9** | B1, B2 | ✅ | 2,5 | %4,3 |
| M6 | Seed verisi | Adana çevresinde 20 bağışçı (her kan grubundan) + 1 "demo talep eden" hesabı. `npm run db:seed` | 8 | B2 | ✅ | 1 | %1,7 |
| B6 | Talep uç noktaları | `POST /api/requests` ve `GET /api/requests/:id`, vizede girişsiz; talep demo hesabına yazılır | **9** | B3, M6 | ✅ | 3 | %5,2 |
| B7 | Eşleştirmeyi talebe bağlama | Talep oluşunca `findMatches` çağrılır, sonuç `matches`'e yazılır; `GET /api/requests/:id/matches` | **10** | B6, M4 | ✅ | 4 | %7,0 |
| T2 | Uçtan uca demo ve ekran görüntüleri (25 Ekim'de Barış'tan geçti) | PR incelemeleri, çakışmaların çözülmesi; kayıt → talep → liste → e-posta akışını baştan sona deneme; rapor için numaralı ekran görüntüleri | 7 | M5, N3, F6 | ✅ | 2 | – |

## Deniz: Frontend (13 sa)

| Kod | Görev | Ayrıntı | Puan | Önce bitmeli | Durum | Saat | Pay |
| --- | --- | --- | --- | --- | --- | --- | --- |
| F1 | Frontend iskeleti | Vite + React + TypeScript + Tailwind + shadcn/ui + React Router (kütüphane modu), sayfa düzeni, üst menü; workspace'e ekleme | **10** | – | ✅ | 3 | %5,2 |
| F2 | API istemcisi | Axios + TanStack Query, `/api` proxy'si, hata mesajını gösterme. Oturum (AuthContext) finalde. | 8 | F1 | ✅ | 2 | %3,5 |
| F4 | Bağışçı kayıt sayfası | Ad, e-posta, şifre, kan grubu, haritadan konum → `POST /api/auth/register` | **9** | F2, H1, B3 | ✅ | 4 | %7,0 |
| F7 | Talep detayı sayfası | Talep bilgileri, liste (H3) ve sonuç haritası (H2, 25 Ekim'de yerleşti) | **9** | F2, B7 | ✅ | 2 | %3,5 |
| H3 | Sıralı bağışçı listesi | Talep detayında sıra, ad, kan grubu, mesafe (yol mesafesi ve süresi doluysa onlar da) | 6 | F7 | ✅ | 2 | %3,5 |
| F6 | Talep oluştur sayfası (25 Ekim'de Barış'tan geçti) | Kan grubu, ünite, hastane, aciliyet, haritadan konum → `POST /api/requests` → talep detayına geçiş | **9** | F2, H1, B6 | ✅ | 2 | – |

## Eda: Eşleştirme motoru ve harita (12,5 sa)

| Kod | Görev | Ayrıntı | Puan | Önce bitmeli | Durum | Saat | Pay |
| --- | --- | --- | --- | --- | --- | --- | --- |
| M1 | Kan grubu uyumluluk matrisi | `COMPATIBILITY` ve `getCompatibleDonorTypes()` (`backend/src/services/matching/compatibility.ts`, kan grubu tipi `@bdm/shared`'den) | **10** | – | ✅ | 1,5 | %2,6 |
| M2 | Haversine mesafe | İki koordinat arası km (`calculateDistance`) | 8 | – | ✅ | 1 | %1,7 |
| M4 | `findMatches` ana fonksiyonu | Uyumluluk + müsaitlik süzgeci, mesafe, Barış'ın M3'üyle yarıçap, sıralama; veritabanından bağımsız saf fonksiyon. M3 gelmeden sabit 50 km ile başlanabilir. | **10** | M1, M3, T1 | ✅ | 2 | %3,5 |
| H1 | Haritadan konum seçme | Leaflet bileşeni: tıkla, işaret koy, koordinatı forma ver | **9** | F1 | ✅ | 4 | %7,0 |
| H2 | Sonuç haritası | Talep (kırmızı), bağışçılar (mavi), yarıçap dairesi; F7'ye yerleşim | **9** | H1 | ✅ | 4 | %7,0 |
| M5 | OSRM yol mesafesi (finalden vizeye alındı) | En yakın 5 aday için OSRM "table" servisinden yol mesafesi ve süresi, 3 sn zaman aşımı, olmazsa Haversine; 5 aday yol mesafesine göre yeniden sıralanır. **"Harita API'si ile mesafe" gereksinimi** | **10** | B7 | ✅ | 2 | – |

> M1, M2 ve M4 Express'e ve veritabanına bağlı değil; Eda kimseyi beklemeden başlayabilir.

## Barış: Testler, yarıçap genişletme, e-posta ve talep oluşturma (13,5 sa)

| Kod | Görev | Ayrıntı | Puan | Önce bitmeli | Durum | Saat | Pay |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | Eşleştirme birim testleri | Vitest: 8 kan grubu, Haversine doğruluğu, yarıçap. **Koddan önce**, `CLAUDE.md`'deki tablodan yazılır. | **9** | – | ✅ | 2,5 | %4,3 |
| M3 | Yarıçap genişletme | 5 → 10 → 25 → 50 km, K = 3 × ünite. `backend/src/services/matching/radius.ts` içinde saf fonksiyon; T1'deki yarıçap testlerini geçer. Eda'nın M4'ü bunu kullanır. | 6 | M2 (ya da Haversine'in imzası) | ✅ | 2 | %3,5 |
| N1 | E-posta servisi | Nodemailer; Ethereal deneme kutusuna örnek "acil kan talebi" e-postası (kan grubu, hastane, aciliyet); rapor için ekran görüntüsü | 7 | B1 | ✅ | 3 | %5,2 |
| ~~F6~~ | ~~Talep oluştur sayfası~~ | 25 Ekim'de Deniz'e geçti | | | ✅ | | |
| ~~T2~~ | ~~Uçtan uca demo ve ekran görüntüleri~~ | 25 Ekim'de Ömer'e geçti | | | ✅ | | |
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
| **15 Kasım** | Vize raporu teslim edildi | | | |

Kalın yazılanlar o gün **bitmesi** gereken görevlerdir.

---

## Final görevleri (15 Kasım)

Vize raporu 15 Kasım'da teslim edildi. Final görevleri 15 Kasım'da dağıtıldı ve **21 Kasım'da son haline getirildi**. Bu son halde kapsam hocanın üç zorunlu gereksinimine göre daraltıldı ve iş Deniz, Eda ile Barış arasında kendi alanlarına göre eşitlendi. Ömer'in yükü bilerek az tutuldu, çünkü koordinasyon, PR incelemeleri, git düzeni ve final raporu da onda.

Her görevin GitHub'da bir issue'su var; issue'larda yapılacaklar, kabul ölçütleri, bağımlılıklar, hazır yapay zekâ istemi, branch/commit/PR kuralları ve **son tarih** yazılı. Bütün issue'lar **"Final sunumu"** kilometre taşında. Saatler kaba tahmindir.

**Planlanan son tarih: bütün final görevleri 6 Aralık 2026, 23.59'a (Türkiye saati) kadar bitmiş ve `main`'e birleşmiş olmalıydı.** İlk yapılacakların son tarihi **22 Kasım 2026, 23.59** idi. Aşağıdaki aşamalar ilk planı gösterir; güncel durum tablolarda yazılıdır. CI 12 Aralık'ta açıldı, X3 yayını 14 Aralık'ta yapılacak.

Tamamlananlar: B4 giriş/JWT ([#34](https://github.com/OmerYurekli05/blood-donation-matching/issues/34)) ve B15 eşleşme durumu ([#35](https://github.com/OmerYurekli05/blood-donation-matching/issues/35)), ikisi de Ömer.

**Durum (12 Aralık):** Bütün final issue'ları kapandı ve değişiklikleri 6 Aralık 2026'da `main`'e birleşti. Açık issue veya PR yok. Son kontrolde (T3) 483 test geçti, sistem uçtan uca denendi. Son kontrolde bulunan bağışçı panelinin çeviri eksiği ([#129](https://github.com/OmerYurekli05/blood-donation-matching/issues/129)) Ömer tarafından 1 Aralık'ta kapatıldı. C1 tamamlandı: CI 12 Aralık 2026'da açıldı. Kalan tek iş X3 yayını (Ömer): 14 Aralık 2026'da yayına alınacak; adres https://blood-donation-49.onrender.com. X3'ün kodu hazır: Render ücretsiz planında SMTP kapalı olduğu için API `EMAIL_MODE=log` ile çalışır ([docs/YAYIN.md](YAYIN.md)); ücretsiz veritabanının 30 günlük süresi sunumu kapsasın diye yayın bu tarihe bırakıldı.

**Final raporu (29 Kasım):** taslak hazır, `docs/report/CEN317_Final_Report_49_taslak.md` kaynağından `docs/report/_araclar/build_final.py` ile üretiliyor (`.docx` ve `.pdf`). Henüz bitmemiş görevlerin yerleri sarı yer tutucuyla bırakıldı; liste taslağın sonundaki "BEKLEYENLER" bölümünde. Görevler birleştikçe doldurulur, 6 Aralık'tan sonra rapor tamamlanır.

### Yük özeti

| Kişi | Alan | Issue | Saat |
| --- | --- | --- | --- |
| Ömer | Koordinasyon, altyapı, admin, rapor ve git | 6 + T3 | 20,5 |
| Deniz | Frontend | 8 | 18,2 |
| Eda | Eşleştirme, harita, talep servisi | 8 | 17,5 |
| Barış | Bildirim, kabul/ret, bağışçı paneli | 9 | 19,4 |
| **Toplam** | | 31 issue | **75,6** |

### Aşamalar ve son tarihler

| Aşama | Son tarih | Görevler |
| --- | --- | --- |
| 1. İlk yapılacaklar (önü açanlar) | **22 Kasım, 23.59** | C1 (Ömer) · F3 (Deniz) · B10, B17 (Eda) · B5 (Barış) |
| 2 | 26 Kasım, 23.59 | D1 (Ömer) · F12, F13, F15, H4 (Deniz) · B11, B12 (Eda) · N4+N5, B18, B16 (Barış) |
| 3 | 30 Kasım, 23.59 | B13 (Ömer) · F5, F10 (Deniz) · X2, M7 (Eda) · N8, M8, F14 (Barış) |
| 4 | 3 Aralık, 23.59 | F11, X3 (Ömer) · F8 (Deniz) · H5, M9 (Eda) · F9, N2 (Barış) |
| 5. Son | **6 Aralık, 23.59** | R1, T3 (Ömer); bütün PR'lar birleşmiş, kod dondurulur |

Sıralamanın nedeni: aşama 1'deki görevler başkalarının işini açıyor. F3 bütün korumalı sayfaları, B10 talep servisindeki diğer işleri, B5 bağışçı panelini açıyor. N4+N5 kritik yolda ve en zor görev olduğu için aşama 2'ye 4 gün süre verildi; N8, M8, H5 ve F9 onu bekliyor.

### Ömer: koordinasyon, altyapı, admin, rapor ve git (20,5 sa)

| Kod | Görev | Issue | Son tarih | Saat | Durum |
| --- | --- | --- | --- | --- | --- |
| C1 | GitHub Actions (her PR'da typecheck, lint, test) | [#67](https://github.com/OmerYurekli05/blood-donation-matching/issues/67) | 22 Kasım | 1,5 | ✅ CI açıldı, 12 Aralık 2026 |
| D1 | Tek komutla Docker Compose (db + api + web) | [#78](https://github.com/OmerYurekli05/blood-donation-matching/issues/78) | 26 Kasım | 1,5 | ✅ |
| B13 | Admin backend'i, admin hesabı ve sayfalama | [#39](https://github.com/OmerYurekli05/blood-donation-matching/issues/39) | 30 Kasım | 5,5 | ✅ |
| F11 | Admin paneli sayfaları | [#47](https://github.com/OmerYurekli05/blood-donation-matching/issues/47) | 3 Aralık | 5 | ✅ |
| X3 | İnternette yayına alma (Render) | [#37](https://github.com/OmerYurekli05/blood-donation-matching/issues/37) | 3 Aralık | 3 | Bekliyor: 14 Aralık 2026'da yayına alınacak; adres https://blood-donation-49.onrender.com |
| R1 | README'de gereksinimlerin karşılanması, LICENSE | [#80](https://github.com/OmerYurekli05/blood-donation-matching/issues/80) | 6 Aralık | 1 | ✅ |
| T3 | Son kontrol (issue'suz, aşağıda) | – | 6 Aralık | 3 | ✅ |

### Deniz: frontend (18,2 sa)

| Kod | Görev | Issue | Son tarih | Saat | Durum |
| --- | --- | --- | --- | --- | --- |
| F3 | Giriş sayfası, oturum, korumalı sayfalar | [#41](https://github.com/OmerYurekli05/blood-donation-matching/issues/41) | 22 Kasım | 4 | ✅ |
| F12 | Kayıt formuna cinsiyet, doğum tarihi, son bağış tarihi | [#42](https://github.com/OmerYurekli05/blood-donation-matching/issues/42) | 26 Kasım | 1 | ✅ |
| F13 | Talep eden olarak kayıt | [#43](https://github.com/OmerYurekli05/blood-donation-matching/issues/43) | 26 Kasım | 1 | ✅ |
| F15 | KVKK açık rıza | [#69](https://github.com/OmerYurekli05/blood-donation-matching/issues/69) | 26 Kasım | 0,5 | ✅ |
| H4 | Sonuç haritası cilası (H5'ten önce birleşmeli) | [#51](https://github.com/OmerYurekli05/blood-donation-matching/issues/51) | 26 Kasım | 1 | ✅ |
| F5 | Bağışçı paneli sayfası | [#45](https://github.com/OmerYurekli05/blood-donation-matching/issues/45) | 30 Kasım | 2,7 | ✅ |
| F10 | Taleplerim sayfası | [#46](https://github.com/OmerYurekli05/blood-donation-matching/issues/46) | 30 Kasım | 2 | ✅ |
| F8 | Mobil uyum ve ana sayfa | [#44](https://github.com/OmerYurekli05/blood-donation-matching/issues/44) | 3 Aralık | 6 | ✅ |

F12, F13 ve F15 aynı dosyada (`Register.tsx`); sırayla birleştirilir ya da tek PR'da yapılır.

**29 Kasım'da eklenenler** (final raporu hazırlanırken bulundu, saat yükü hesabına dahil değil):

| Kod | Görev | Issue | Son tarih | Saat | Durum |
| --- | --- | --- | --- | --- | --- |
| – | Kayıt formu: bağışçıda telefon zorunlu ama "(isteğe bağlı)" yazıyor | [#108](https://github.com/OmerYurekli05/blood-donation-matching/issues/108) | 6 Aralık | 0,3 | ✅ |
| – | Sonuç haritası: işaretlerde sıra numarası ve "H" görünmüyor (H4 sonrası hata) | [#109](https://github.com/OmerYurekli05/blood-donation-matching/issues/109) | 6 Aralık | 0,5 | ✅ |
| I18N | TR / EN dil desteği, sağ üstte dil değiştirici | [#110](https://github.com/OmerYurekli05/blood-donation-matching/issues/110) | 6 Aralık | 5 | ✅ |

I18N, Barış'ın F9 ve F14 görevleriyle aynı sayfalara (`DonorDashboard.tsx`, `RequestDetail.tsx`) dokunur. Önce altyapı ve diğer sayfalar birleşir; bu iki sayfanın çevirisi F9 ve F14'ten sonra yapılır.

### Eda: eşleştirme, harita ve talep servisi (17,5 sa)

| Kod | Görev | Issue | Son tarih | Saat | Durum |
| --- | --- | --- | --- | --- | --- |
| B10 | Talep sahipliği, başkasının talebi 404 | [#48](https://github.com/OmerYurekli05/blood-donation-matching/issues/48) | 22 Kasım | 1 | ✅ |
| B17 | Süresi dolan talepleri kapatan zamanlanmış iş | [#56](https://github.com/OmerYurekli05/blood-donation-matching/issues/56) | 22 Kasım | 1,5 | ✅ |
| B11 | Taleplerim ve talep durumu, backend | [#49](https://github.com/OmerYurekli05/blood-donation-matching/issues/49) | 26 Kasım | 2 | ✅ |
| B12 | Gizlilik kuralı | [#50](https://github.com/OmerYurekli05/blood-donation-matching/issues/50) | 26 Kasım | 2 | ✅ |
| X2 | Puanlama ve uygunluk kuralları | [#52](https://github.com/OmerYurekli05/blood-donation-matching/issues/52) | 30 Kasım | 4 | ✅ |
| M7 | Yeni bağışçıyı açık taleplere eşleştirme | [#54](https://github.com/OmerYurekli05/blood-donation-matching/issues/54) | 30 Kasım | 3 | ✅ |
| H5 | Haritada yol rotası (OSRM route) | [#70](https://github.com/OmerYurekli05/blood-donation-matching/issues/70) | 3 Aralık | 2 | ✅ |
| M9 | Mesafe deneyi: Haversine ile OSRM (rapor için) | [#71](https://github.com/OmerYurekli05/blood-donation-matching/issues/71) | 3 Aralık | 2 | ✅ |

### Barış: bildirim, kabul/ret ve bağışçı paneli (19,4 sa)

| Kod | Görev | Issue | Son tarih | Saat | Durum |
| --- | --- | --- | --- | --- | --- |
| B5 | Bağışçı paneli, backend uçları | [#38](https://github.com/OmerYurekli05/blood-donation-matching/issues/38) | 22 Kasım | 2,7 | ✅ |
| N4+N5 | E-postadan kabul / ret ve sonuç sayfası | [#59](https://github.com/OmerYurekli05/blood-donation-matching/issues/59) | 26 Kasım | 6,5 | ✅ |
| B18 | Telefon doğrulaması, bağışçıda zorunlu | [#79](https://github.com/OmerYurekli05/blood-donation-matching/issues/79) | 26 Kasım | 1 | ✅ |
| B16 | İstek sınırı (B10 birleştikten sonra) | [#36](https://github.com/OmerYurekli05/blood-donation-matching/issues/36) | 26 Kasım | 1 | ✅ |
| N8 | Talep edene bildirim | [#60](https://github.com/OmerYurekli05/blood-donation-matching/issues/60) | 30 Kasım | 2 | ✅ |
| M8 | Bağış yapıldı, son bağış tarihinin güncellenmesi | [#55](https://github.com/OmerYurekli05/blood-donation-matching/issues/55) | 30 Kasım | 1 | ✅ |
| F14 | Talep detayında eşleşme durumu ve otomatik yenileme | [#61](https://github.com/OmerYurekli05/blood-donation-matching/issues/61) | 30 Kasım | 1,5 | ✅ |
| F9 | Bağışçı panelinde gelen talepler | [#62](https://github.com/OmerYurekli05/blood-donation-matching/issues/62) | 3 Aralık | 2,7 | ✅ |
| N2 | Gerçek SMTP (Gmail) | [#58](https://github.com/OmerYurekli05/blood-donation-matching/issues/58) | 3 Aralık | 1 | ✅ |

### Neden bu dağılım

- **Ömer** sistemin koordinasyonunu, PR incelemelerini, git düzenini ve final raporunu yürütüyor. Bu yüzden kodda altyapı (C1, D1, X3) ve admin bölümü (B13 + F11, uçlar ile sayfa tek elde) onda.
- **Barış'ta kabul/ret akışının tamamı var:** e-posta servisini (N1, N3) o yazdı. Bu yüzden kabul/ret (N4+N5) ve sonuç sayfası, talep edene bildirim (N8), bağış yapıldı (M8), durum rozetleri (F14) ve bağışçı paneli (B5 + F9) Barış'ta.
- **Eda'da eşleştirme motoru ve talep servisi var:** sahiplik (B10), durum (B11), gizlilik (B12) ve süre dolumu (B17) aynı dosyalarda; tek kişide olunca çakışma olmaz.
- **Deniz'de frontend sayfaları var.** Harita cilası (H4) da onda, çünkü harita onun yazdığı talep detayı sayfasında duruyor.

### Hocanın zorunlu gereksinimleriyle ilişki

| Gereksinim | Vizede | Finalde güçlendiren görevler |
| --- | --- | --- |
| Harita API'si ile mesafe | Haversine + OSRM yol mesafesi (M5) | H4, H5 (yol rotası), M9 (ölçüm) |
| Uyumluluk matrisine göre otomatik eşleştirme | Matris + yarıçap genişletme | X2, M7, M8 |
| Bildirim mekanizması | Ethereal e-posta (N3) | B15 ✓, N2, N4+N5, N8, F14 |

### T3: Final öncesi son kontrol (Ömer, issue'suz)

6 Aralık 23.59'dan önce yapılır; bundan sonra kod dondurulur ve yalnızca rapor ve sunuma geçilir.

1. **Temiz kurulum:** Boş bir klasöre klonlanır; README'deki adımlar ve `docker compose up` (D1) baştan denenir.
2. **Uçtan uca senaryo:** Şu akış baştan sona hatasız çalışmalı:
   - bağışçı kaydı (uygunluk alanları, telefon, KVKK)
   - talep eden kaydı ve giriş
   - talep oluşturma
   - eşleşme listesi, harita ve yarıçap
   - e-posta
   - kabul
   - yol rotası ve talep edene bildirim
   - "bağış yaptı"
   - talep karşılandı

   Ek senaryolar da denenir: hiç eşleşme çıkmayan talep, süresi dolan talep, OSRM kapalıyken Haversine'e dönülmesi, yeni bağışçının açık talebe eklenmesi.
3. **Sözleşme kontrolü:** `docs/API.md` ile kod ve `shared/` uyumlu.
4. **Depo düzeni:**
   - CI yeşil.
   - "Final sunumu" kilometre taşında açık issue yok.
   - Bütün PR'lar birleşmiş.
   - `omer`, `deniz`, `eda`, `baris` branch'leri `main` ile eşit.
5. **Canlı demo (X3):** adres çalışıyor, seed sunuma uygun, demo hesaplar README'de.
6. **Hatalar:** Bulunan her hata için küçük bir issue açılıp alanın sahibine atanır; düzeltmeler 6 Aralık'tan önce birleşir.
7. **Rapor için:** ekran görüntüleri, M9'un mesafe deneyi tablosu ve R1'deki gereksinim tablosu toplanır.

### Kurallar (issue'larda da yazılı)

- Herkes kendi branch'inde (`omer`, `deniz`, `eda`, `baris`) çalışır. Başlamadan `git pull origin main`.
- Bir issue = bir PR. PR açıklamasında `Closes #<issue>` bulunur. En az 1 ekip arkadaşı onaylamadan birleştirilmez; CI 12 Aralık 2026'dan beri aktif, otomatik kontroller de geçmelidir.
- PR öncesi `npm run typecheck`, `npm run lint`, `npm test`, `npm run format` hatasız olmalı.
- Veritabanı şemasını yalnızca Ömer değiştirir. Yeni paket tam sürümle eklenir ve `CLAUDE.md`'deki sürüm tablosuna yazılır.
- API değişirse `docs/API.md` ve `shared/` aynı PR'da güncellenir.
- Son tarihe yetişemeyecek kişi en az bir gün önce issue'ya yorum yazar ve Ömer'i etiketler.

### İleride yapılabilecekler (final raporu, "5. Conclusions")

Bu görevler final kapsamından çıkarıldı. Final raporunun **"5. Conclusions"** bölümünde gelecek planı olarak anlatılır; issue'ları silindi.

| Görev | Ne yapacaktı | Neden çıkarıldı |
| --- | --- | --- |
| **Çok dalgalı bildirim** (eski N6a + N6b) | Yanıt gelmeyen taleplerde aciliyete göre 15 / 30 / 60 dk sonra sıradaki K bağışçıya yeni e-posta; en fazla 5 dalga. | Tek dalga e-posta ile kabul/ret bildirim şartını karşılıyor; zamanlayıcı ve durum takibi gerektiren karmaşık bir iş. |
| **Canlı durum, Socket.IO** (eski B14) | Talep detayı, bağışçı kabul edince sayfa yenilenmeden güncellenir. | F14'teki 15 saniyelik otomatik yenileme aynı ihtiyacı karşılıyor; yeni teknoloji ve yayına almayı zorlaştırıyor. |

Kapsamdan tamamen çıkarılanlar (raporda anılmaz): web push / Firebase (N7), adresten konum bulma / Nominatim (X1), performans testi (T4), hastane listesi (F16).

---

## Rapor

### Vize raporu (teslim edildi, 15 Kasım)

Rapor yükü iş dağılımına sayılmaz, herkes kendi alanını yazar. Şablon: CEN317 Interim Report (İngilizce). Vizede bilerek yapılmayanlar (giriş, e-postadan kabul/ret, bağışçı paneli) "5. Future Improvements" bölümünde **plan olarak** anlatılır. Hocanın üç zorunlu gereksinimi Bölüm 4'te ekran görüntüsü, kod eki ve test çıktısıyla gösterilir.

| Bölüm | Kim |
| --- | --- |
| Abstract, 1. Project Introduction | Ortak (Barış toparlar) |
| 2. Relevant Studies and Literature Review | Eda (algoritmalar ağırlıklı), herkes 1–2 kaynak ekler |
| 3. Project Materials | Herkes kendi alanının alt bölümünü yazar |
| 4. Current State of the Project | Herkes kendi ekran görüntüleri ve açıklaması |
| 5. Future Improvements | Ortak, o günkü "Final sunumuna kalanlar" listesinden (21 Kasım'da yerini "Final görevleri" bölümü aldı) |
| About the Authors and Author Contributions | Herkes kendi paragrafı |
| Appendices (kod ekleri, klasör yapısı) | Herkes kendi kod parçası |
| Birleştirme, format, kaynakça (APA 7), içindekiler, şekil/tablo numaraları | Barış |

### Final raporu

Şablon: `docs/report/CEN317_Final_Report_Sablon.docx`. Bölümler vizeden farklı: "4. The Project" (sistem nasıl çalışıyor, hangi sonuçlar alındı) ve "5. Conclusions" (sonuç ve gelecek planı). Final raporunu **Ömer** hazırlar ve birleştirir; herkes kendi issue'su bitince o alanın ekran görüntüsünü, kısa açıklamasını ve rapora girecek kod parçasını Ömer'e verir.

- **4. The Project:** uçtan uca akışın ekran görüntüleri (T3), mesafe deneyi tablosu (M9), README'deki gereksinim tablosu (R1).
- **5. Conclusions:** final kapsamından çıkarılan çok dalgalı bildirim ve canlı durum (Socket.IO) gelecek planı olarak anlatılır (bkz. [İleride yapılabilecekler](#ileride-yapılabilecekler-final-raporu-5-conclusions)).
