# Görev Dağılımı

Ekipçe 17 Ekim 2026'da kararlaştırıldı, aynı gün vize kapsamı daraltıldı. Saatler kaba tahmindir. Yüzde, görevin **vize toplamı (70,5 saat)** içindeki payıdır. Rapor yazımı bu hesaba dahil değildir (bkz. [Rapor](#rapor)).

## Ekip

| Kişi | GitHub | Branch | Alan | Vize yükü |
| --- | --- | --- | --- | --- |
| Ömer | [OmerYurekli05](https://github.com/OmerYurekli05) | `omer` | Backend ve veritabanı | 21 sa · %30 |
| Deniz | [denizsevdi](https://github.com/denizsevdi) | `deniz` | Frontend | 17 sa · %24 |
| Eda | [edabassbayan](https://github.com/edabassbayan) | `eda` | Eşleştirme motoru ve harita | 17 sa · %24 |
| Barış | [barisay0](https://github.com/barisay0) | `baris` | Bildirim, talep oluşturma, testler | 15,5 sa · %22 (+5 sa yetişirse) |

## Vize hedefi (kod 1 Kasım akşamı dondurulur)

Vizede raporun "Mevcut durum" bölümüne ekran görüntüsü alınacak kadar çalışan **tek bir ana akış** yeterlidir:

> Bağışçı kaydolur ve haritadan konumunu seçer → talep eden talep oluşturur → sistem uyumlu bağışçıları bulur, en yakınlar için OSRM ile yol mesafesini alır ve sıralar → eşleşen bağışçılara e-posta gider → talep sayfasında harita ve sıralı liste görünür.

Hocanın üç zorunlu gereksinimi (harita API'si ile mesafe, uyumluluk matrisine göre eşleştirme, bildirim) bu akışla karşılanır. Bu akışa doğrudan hizmet etmeyen işler (bağışçı paneli, profil düzenleme, taleplerimi listele) finale taşındı.

---

## Öncelik sistemi

Her görevin üç bilgisi var:

**Aşama:** Görevin hangi sırada yapılacağı. Bir göreve başlamadan önce, o görevin "Önce bitmeli" sütunundaki işler bitmiş olmalı.

| Aşama | Tarih | Amaç |
| --- | --- | --- |
| **0 · Temel** | 17–19 Ekim | Herkesin üstüne kuracağı zemin: sözleşme, şema, iskeletler, matris |
| **1 · Çekirdek** | 20–23 Ekim | Birbirinden bağımsız ana parçalar: auth, eşleştirme motoru ve testleri, harita bileşeni, e-posta servisi |
| **2 · Özellikler** | 23–26 Ekim | Parçaları kullanan uç noktalar ve sayfalar |
| **3 · Entegrasyon** | 27–30 Ekim | Her şeyi birleştirme, uçtan uca akış, ekran görüntüleri |

**Puan (1–10):** Görevin vize demosu için ne kadar kritik olduğu.

| Puan | Anlamı |
| --- | --- |
| **9–10** | Kritik yol. Bu bitmeden başka işler başlayamaz ya da demo hiç çalışmaz. **Önce bunlar.** |
| **7–8** | Ana akışın parçası. Eksik olursa demoda bir adım kopuk kalır. |
| **4–6** | Gerekli ama sadeleştirilebilir. Geride kalınırsa **ilk kesilecekler bunlar.** |

**Önce bitmeli:** Bu göreve başlamak (ya da main'e birleştirmek) için hazır olması gereken görevler.

---

## Geçiş kuralları

Bunlar "bu bitmeden şuna geçme" kurallarıdır. Ekipteki herkes uyar.

1. **API sözleşmesi (B8) ve Prisma şeması (B2) 19 Ekim'de dondurulmadan** kimse backend'e bağlanan kod yazmaz. Frontend bu tarihe kadar sadece iskelet (F1) ve sahte veriyle çalışır.
2. **Eşleştirme testleri (T1) koddan önce yazılır.** Barış, `CLAUDE.md`'deki uyumluluk tablosundan ve formüllerden testleri yazar. Eda'nın uyumluluk matrisi (M1) bu testlerin 8 kan grubu kısmını geçmeden `findMatches`'e (M4) geçilmez.
3. **Haversine (M2) bilinen bir mesafeyle doğrulanmadan** yarıçap genişletmeye (M3) geçilmez. Örnek: Adana merkez (36.9914, 35.3308) ile Mersin merkez (36.8121, 34.6415) arası kuş uçuşu ~64,5 km çıkmalı.
4. **`findMatches` (M4) bütün testleri (T1) geçmeden** backend'e bağlanmaz (B7).
5. **Kayıt, giriş ve rol kontrolü (B3) main'e girmeden** talep uç noktaları (B6) main'e birleştirilmez.
6. **Frontend iskeleti (F1) ve API istemcisi (F2) main'e girmeden** hiçbir sayfa PR'ı açılmaz. Herkes aynı iskeletin üstüne yazar.
7. **Harita bileşeni (H1) main'e girene kadar** kayıt (F4) ve talep oluştur (F6) sayfalarında konum için geçici olarak elle enlem/boylam kutusu kullanılır, sonra bileşenle değiştirilir.
8. **E-posta önce sadece ekip üyelerinin kendi adreslerine** (ya da Ethereal'e) gönderilerek denenir. Gerçek eşleşme akışına (B7) bağlanmadan önce e-posta içeriği ekipçe onaylanmış olmalı.
9. **Entegrasyon (aşama 3) başlamadan** herkes kendi aşama 0–2 işlerini PR ile main'e birleştirmiş olmalı.
10. **OSRM her zaman yedekli çağrılır (M5):** zaman aşımı 3 sn, hata ya da zaman aşımında Haversine değeri gösterilir. OSRM'e sadece en yakın 5 aday için istek atılır, bütün bağışçılar için değil.
11. **26 Ekim kontrolü:** Aşama 2 bitmemişse puanı en düşük işlerden başlayarak kesilir: önce sıralı liste (H3, harita açılır pencereleri yeterli olur), sonra OSRM (M5, vizede Haversine gösterilir ve OSRM planı raporda açıkça yazılır). Kesilen her şey raporun "5. Future Improvements" bölümüne yazılır.

---

## Bağımlılık haritası

Ok yönü "önce bunun bitmesi gerekir" demektir. GitHub bu diyagramı otomatik çizer.

```mermaid
flowchart LR
  subgraph A0["Aşama 0 · Temel"]
    B8[B8 API sözleşmesi]
    B2[B2 Prisma şeması]
    B1[B1 Express iskeleti]
    B9[B9 Docker]
    F1[F1 Frontend iskeleti]
    M1[M1 Uyumluluk matrisi]
    M2[M2 Haversine]
  end
  subgraph A1["Aşama 1 · Çekirdek"]
    B3[B3 Kayıt/giriş/JWT/rol]
    M6[M6 Seed verisi]
    M3[M3 Yarıçap genişletme]
    M4[M4 findMatches]
    T1[T1 Eşleştirme testleri]
    F2[F2 API istemcisi]
    H1[H1 Konum seçme bileşeni]
    N1[N1 E-posta servisi]
  end
  subgraph A2["Aşama 2 · Özellikler"]
    B6[B6 Talep uçları]
    F3[F3 Giriş sayfası]
    F4[F4 Kayıt sayfası]
    F6[F6 Talep oluştur]
    H2[H2 Sonuç haritası]
    M5[M5 OSRM yol mesafesi]
    N3[N3 Eşleşenlere e-posta]
  end
  subgraph A3["Aşama 3 · Entegrasyon"]
    B7[B7 Eşleştirmeyi talebe bağlama]
    F7[F7 Talep detayı sayfası]
    H3[H3 Sıralı bağışçı listesi]
    T2[T2 Uçtan uca test]
  end

  B1 --> B3
  B2 --> B3
  B3 --> B6
  B2 --> M6
  M1 --> M6
  M2 --> M3
  M1 --> M4
  M3 --> M4
  T1 --> M4
  M4 --> M5
  F1 --> F2
  B8 --> F2
  F1 --> H1
  B1 --> N1
  N1 --> N3
  B2 --> N3
  F2 --> F3
  F2 --> F4
  H1 --> F4
  F2 --> F6
  H1 --> F6
  H1 --> H2
  B6 --> B7
  M4 --> B7
  T1 --> B7
  N3 --> B7
  F2 --> F7
  H2 --> F7
  F7 --> H3
  B7 --> T2
  F4 --> T2
  F6 --> T2
  H3 --> T2
  M5 --> T2
```

---

## Ömer: Backend ve veritabanı (21 sa)

| Sıra | Kod | Görev | Ayrıntı | Alan | Aşama | Puan | Önce bitmeli | Saat | Pay |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | B8 | API sözleşmesi | Her uç nokta için istek/yanıt örnekleri. **19 Ekim'de dondurulur.** | Backend | 0 | **10** | – | 1 | %1,4 |
| 2 | B2 | Prisma şeması ve migration | users, donors, blood_requests, matches, notifications tabloları ve enum'lar | Veritabanı | 0 | **10** | – | 3 | %4,3 |
| 3 | B1 | Express iskeleti | Klasör yapısı, CORS, hata yakalama; npm workspaces ve `shared/` paketi (Zod şemaları, kan grubu sabiti) | Kurulum | 0 | **9** | – | 3 | %4,3 |
| 4 | B9 | Docker Compose ve ortam dosyaları | `docker-compose.yml` ve `.env.example` hazır; README'ye çalıştırma adımları ve Neon yedeği | Kurulum | 0 | 4 | – | 0,5 | %0,7 |
| 5 | B3 | Kayıt, giriş, JWT ve rol kontrolü | bcryptjs ile şifre, token üretimi, `/auth/me`, donor / requester kontrolü. Bağışçı kaydında kan grubu ve konum da kaydedilir. | Backend | 1 | **9** | B1, B2 | 5,5 | %7,8 |
| 6 | M6 | Seed verisi | Adana çevresinde 20 sahte bağışçı, birkaç talep eden hesap | Veritabanı | 1 | 6 | B2, M1 (kan grubu sabiti) | 1 | %1,4 |
| 7 | B6 | Talep uç noktaları | Talep oluştur ve detay (taleplerimi listele finale kaldı) | Backend | 2 | 8 | B3 | 3 | %4,3 |
| 8 | B7 | Eşleştirmeyi talebe bağlama | Talep oluşunca `findMatches` çağrılır, sonuç `matches` tablosuna yazılır, e-posta tetiklenir; `/requests/:id/matches` | Backend | 3 | **9** | B6, M4 + T1, N3 | 4 | %5,7 |

## Deniz: Frontend (17 sa)

| Sıra | Kod | Görev | Ayrıntı | Alan | Aşama | Puan | Önce bitmeli | Saat | Pay |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | F1 | Frontend iskeleti | Vite + React + TypeScript + Tailwind + shadcn/ui + React Router (kütüphane modu), sayfa düzeni ve üst menü | Kurulum | 0 | **9** | – | 3 | %4,3 |
| 2 | F2 | API istemcisi ve oturum | Axios + TanStack Query, AuthContext, korumalı sayfalar | Frontend | 1 | 8 | F1, B8 | 4 | %5,7 |
| 3 | F4 | Kayıt sayfası | Rol seçimi; bağışçıysa kan grubu ve haritadan konum | Frontend | 2 | 8 | F2, H1 (yoksa geçici enlem/boylam kutusu) | 4 | %5,7 |
| 4 | F3 | Giriş sayfası | Form, hata mesajları, role göre yönlendirme | Frontend | 2 | 7 | F2 | 2 | %2,8 |
| 5 | F7 | Talep detayı sayfası | Harita ve liste yerleşimi, talep bilgileri | Frontend | 3 | 8 | F2, H2 | 2 | %2,8 |
| 6 | H3 | Sıralı bağışçı listesi | Talep detayında mesafe ve durumla liste bileşeni | Frontend | 3 | 5 | F7 | 2 | %2,8 |

## Eda: Eşleştirme motoru ve harita (17 sa)

| Sıra | Kod | Görev | Ayrıntı | Alan | Aşama | Puan | Önce bitmeli | Saat | Pay |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | M1 | Kan grubu uyumluluk matrisi | `COMPATIBILITY` sabiti ve `getCompatibleDonorTypes()` (`shared/` içinde) | Eşleştirme | 0 | **9** | – | 1,5 | %2,1 |
| 2 | M2 | Haversine mesafe | İki koordinat arası km, bilinen bir mesafeyle doğrulanır | Eşleştirme | 0 | 8 | – | 1 | %1,4 |
| 3 | M3 | Yarıçap genişletme | 5 → 10 → 25 → 50 km, K = 3 × ünite | Eşleştirme | 1 | 7 | M2 | 2 | %2,8 |
| 4 | M4 | `findMatches` ana fonksiyonu | Süzgeç + mesafe + yarıçap + mesafeye göre sıralama; veritabanından bağımsız saf fonksiyon | Eşleştirme | 1 | **9** | M1, M3, T1 (matris testleri geçmiş) | 2 | %2,8 |
| 5 | H1 | Haritadan konum seçme | Leaflet bileşeni: tıkla, işaret koy, koordinatı forma ver | Harita | 1 | 8 | F1 | 4 | %5,7 |
| 6 | H2 | Sonuç haritası | Talep (kırmızı), bağışçılar (mavi), yarıçap dairesi | Harita | 2 | 8 | H1 | 4 | %5,7 |
| 7 | M5 | OSRM yol mesafesi | Haversine ile süzülen adaylardan en yakın 5 kişi için OSRM'den gerçek yol mesafesi ve süresi. OSRM 3 sn içinde cevap vermezse ya da hata verirse Haversine değeri kullanılır. **"Harita API'si ile mesafe" zorunlu gereksinimini karşılar.** | Eşleştirme | 2 | 7 | M4 | 2,5 | %3,5 |

> M1–M5 Express'e ve veritabanına bağlı değil. Eda, Ömer'in iskeletini beklemeden kendi branch'inde yazabilir.

## Barış: Bildirim, talep oluşturma ve testler (15,5 sa)

| Sıra | Kod | Görev | Ayrıntı | Alan | Aşama | Puan | Önce bitmeli | Saat | Pay |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | T1 | Eşleştirme birim testleri | Vitest: 8 kan grubu, Haversine doğruluğu, yarıçap. **Koddan önce**, `CLAUDE.md`'deki tablo ve formüllerden yazılır; Eda'nın kodu bu testlerle doğrulanır. | Test | 1 | 8 | – | 2,5 | %3,5 |
| 2 | N1 | E-posta servisi | Nodemailer, Gmail uygulama şifresi, gönderim fonksiyonu; denemeler Ethereal'de | Bildirim | 1 | 7 | B1 | 3 | %4,3 |
| 3 | F6 | Talep oluştur sayfası | Kan grubu, ünite, hastane, aciliyet, konum (Eda'nın harita bileşeniyle) | Frontend | 2 | 8 | F2, H1 (yoksa geçici enlem/boylam kutusu) | 4 | %5,7 |
| 4 | N3 | Eşleşenlere e-posta gönderme | Sade şablon (kan grubu, hastane, mesafe, aciliyet), en iyi K bağışçıya gönderim, `notifications` kaydı | Bildirim | 2 | 7 | N1, B2 | 4 | %5,7 |
| 5 | T2 | Uçtan uca test ve demo provası | Kayıt → talep → eşleşme → e-posta akışı, rapor için ekran görüntüleri | Test | 3 | 6 | B7, F4, F6, F7, H3 | 2 | %2,8 |
| – | N4 | *Yetişirse:* E-postadan kabul / ret | İmzalı link, kabul/ret uçları, `matches` durumunu güncelleme. Vize toplamına sayılmaz; yetişmezse finalin ilk işi. | Bildirim | 3 | 4 | N3, B7 | 5 | – |

> Barış'ın ilk günlerinde (aşama 0): Gmail uygulama şifresini alıp e-posta gönderimini küçük bir denemeyle doğrulamak ve rapor için 2–3 literatür kaynağı bulmak.

---

## Günlük sıralama özeti

| Tarih | Ömer | Deniz | Eda | Barış |
| --- | --- | --- | --- | --- |
| **17–19 Ekim** | B8, B2, B1, B9 | F1 | M1, M2 | E-posta denemesi, kaynak taraması |
| **20–23 Ekim** | B3, M6 | F2 | M3, M4, H1 | T1, N1 |
| **23–26 Ekim** | B6 | F4, F3 | H2, M5 | F6, N3 |
| **26 Ekim** | **Kontrol:** aşama 2 bitti mi? Bitmediyse kural 11'e göre kesinti. | | | |
| **27–30 Ekim** | B7, PR incelemeleri | F7, H3 | Entegrasyon desteği | T2, ekran görüntüleri; yetişirse N4 |
| **31 Ekim – 1 Kasım** | Tampon. **1 Kasım akşamı kod dondurulur.** | | | |

## Takvim

| Tarih | Ne olacak |
| --- | --- |
| 17–19 Ekim | Herkes kurulumu bitirir ([KURULUM.md](KURULUM.md)). Aşama 0. Şema ve API sözleşmesi **19 Ekim'de dondurulur.** |
| 20–26 Ekim | Aşama 1 ve 2. **26 Ekim:** ilerleme kontrolü, gerekirse kesinti. |
| 27–30 Ekim | Aşama 3: entegrasyon, uçtan uca akış, ekran görüntüleri. |
| 31 Ekim – 1 Kasım | Tampon gün. **1 Kasım akşamı kod dondurulur.** |
| 2–7 Kasım | Vize haftası, projeye dokunulmaz. |
| 8 Kasım | Rapor son kontrol (format, içindekiler, kaynakça, PDF). |
| 9 Kasım | Vize raporu teslimi. |

---

## Final sunumuna kalanlar

Vizeden sonra yapılacaklar. Kişiler **öneridir**, vize sonrası yeniden konuşulacak. Sıra, finalde hangisinin önce yapılacağını gösterir.

| Sıra | Kod | Görev | Ayrıntı | Alan | Önce bitmeli | Saat | Önerilen kişi |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | N4 | E-postadan kabul / ret | İmzalı link, kabul/ret uçları, `matches` durumunu güncelleme (vizede yetişmediyse) | Bildirim | N3, B7 | 5 | Barış |
| 2 | N5 | Kabul/ret sonuç sayfası | Linke tıklayınca açılan teşekkür / bilgi sayfası | Bildirim | N4 | 1,5 | Barış |
| 3 | B5 | Bağışçı uç noktaları | Profil okuma/güncelleme, konum, müsaitlik anahtarı | Backend | – | 3 | Ömer |
| 4 | F5 | Bağışçı paneli | Profil, müsaitlik anahtarı, son bağış tarihi | Frontend | B5 | 3 | Deniz |
| 5 | F9 | Bağışçı panelinde gelen talepler | Bağışçıya gelen taleplerin listesi ve durumları | Frontend | F5, N4 | 2 | Barış |
| 6 | — | Taleplerimi listele | Talep edenin kendi talepleri (uç nokta ve sayfa) | Backend + Frontend | – | 2 | Ömer + Deniz |
| 7 | — | Talep durumu yönetimi | Talebi kapatma / iptal, `fulfilled` / `expired` geçişleri | Backend | N4 | 2 | Ömer |
| 8 | X2 | Ağırlıklı puanlama ve uygunluk kuralları | Mesafe + tam grup + yanıt oranı; 90/120 gün, yaş 18–65 süzgeci | Eşleştirme | N4 (yanıt oranı için) | 4 | Eda |
| 9 | — | Çok dalgalı bildirim | Aciliyete göre 15/30/60 dk bekleme, yeterli kabul yoksa sıradaki bağışçılar | Eşleştirme / Bildirim | N4, talep durumu yönetimi | 6 | Eda + Barış |
| 10 | — | Gizlilik kuralı | Kabul edilene kadar telefon gizli, konum ~500 m'ye yuvarlanmış | Backend | N4 | 2 | Ömer |
| 11 | X1 | Adresten konum bulma | Nominatim vekil ucu ve arama kutusu | Backend | – | 3 | Ömer |
| 12 | F8 | Mobil uyum ve görünüm | Tailwind kırılma noktaları, genel cila | Frontend | – | 3 | Deniz |
| 13 | — | Ana sayfa | Tanıtım, "Bağışçı ol" / "Acil talep" butonları | Frontend | – | 3 | Deniz |
| 14 | — | Admin paneli | Kullanıcı/talep tabloları, sahte talep silme, istatistikler | Backend + Frontend | – | 10 | Ömer + Deniz |
| 15 | — | Push bildirimi | Firebase Cloud Messaging ile web push | Bildirim | N3 | 6 | Barış |
| 16 | — | Canlı durum | Socket.IO ile talep sayfasında anlık güncelleme | Backend + Frontend | N4 | 5 | Ömer + Deniz |
| 17 | X3 | İnternette yayına alma | Render veya Railway'de demo | Kurulum | Hepsi | 3 | Ömer |
| 18 | — | Hata düzeltme, test, cila | Genel | Hepsi | – | ~8 | Herkes |

---

## Rapor

Rapor yükü iş dağılımına sayılmaz, herkes kendi alanını yazar. Şablon: CEN317 Interim Report (İngilizce).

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
