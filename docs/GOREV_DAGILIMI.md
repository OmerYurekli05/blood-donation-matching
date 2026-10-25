# Görev Dağılımı

Ekipçe 17 Ekim 2026'da kararlaştırıldı, **19 Ekim'de vize kapsamı daraltıldı**: vize raporunda projenin tamamı yerine **somut, çalışan bir parça** gösterilecek. Bu yüzden vizede yalnızca ana akışın çekirdeği yapılır; gerisi finale kalır ve raporun "5. Future Improvements" bölümüne yazılır.

**Vize görevlerinin son tarihi: 25 Ekim 2026 akşamı.** 26–31 Ekim tampon ve rapor, **1 Kasım akşamı kod dondurulur.**

**Durum (25 Ekim):** ✅ işaretli görevler `main`'e birleşti. Tamamlanan: B8, B2, B1, B9, B3, M6, B6, B7, M5 (Ömer; OSRM yol mesafesi 25 Ekim'de finalden vizeye alındı, "harita API'si ile mesafe" gereksinimi için) · F1, F2, F4, H3 (Deniz; F7'de yalnızca haritanın yerleştirilmesi kaldı) · M1, M2, M4, H1 (Eda) · T1, M3, N1 (Barış).

Saatler kaba tahmindir. 19 Ekim'de iş yükü eşitlensin diye **M3 Eda'dan Barış'a geçti** (zorluk payları Deniz %35, Eda %34, Barış %31). Yüzde, görevin vize toplamı (57,5 saat, tamamlananlar dahil) içindeki payıdır. Rapor yazımı bu hesaba dahil değildir (bkz. [Rapor](#rapor)).

## Ekip

| Kişi | GitHub | Branch | Alan | Vize yükü |
| --- | --- | --- | --- | --- |
| Ömer | [OmerYurekli05](https://github.com/OmerYurekli05) | `omer` | Backend ve veritabanı | 18 sa · %31 (tamamlandı) |
| Deniz | [denizsevdi](https://github.com/denizsevdi) | `deniz` | Frontend | 13 sa · %23 (11 sa tamamlandı) |
| Eda | [edabassbayan](https://github.com/edabassbayan) | `eda` | Eşleştirme motoru ve harita | 12,5 sa · %22 (8,5 sa tamamlandı) |
| Barış | [barisay0](https://github.com/barisay0) | `baris` | Testler, yarıçap genişletme, e-posta, talep oluşturma | 13,5 sa · %23 (7,5 sa tamamlandı) |

## Kalan vize görevleri (25 Ekim)

Son tarih, PR'ın açılmış olması gereken gündür. **F2'nin son tarihi 21 Ekim'den 23 Ekim'e kaydırıldı**; dağılım değişmedi.

| Kişi | Kod | Görev | Son tarih | Önce bitmeli | Saat |
| --- | --- | --- | --- | --- | --- |
| Eda | H2 | Sonuç haritası (ayrı bileşen, ör. `components/ResultMap.tsx`) | **24 Ekim** (gecikti) | – | 4 |
| Barış | F6 | Talep oluştur sayfası | **24 Ekim** (gecikti) | – | 4 |
| Deniz | F7 | Talep detayı sayfası: kalan iş, H2 haritasının sayfaya yerleştirilmesi (talep bilgileri ve liste bitti) | **25 Ekim** | H2 | 0,5 |
| Barış | T2 | Uçtan uca demo ve ekran görüntüleri | **25 Ekim** | F4, F6, F7 | 2 |
| Ömer | – | Vize görevleri bitti; PR incelemesi ve entegrasyon desteği | – | – | – |

Kalan yük: Deniz 0,5 sa · Eda 4 sa · Barış 6 sa. Backend uçlarının hepsi (`POST /api/auth/register`, `POST /api/requests`, `GET /api/requests/:id`, `GET /api/requests/:id/matches`) ve frontend API istemcisi (F2) hazır; F6 ve H2 hemen başlayabilir. H2 gelmeden F7 tamamlanamaz, F6 ve F7 gelmeden T2 yapılamaz.

## Vize hedefi

Raporun "Mevcut durum" bölümüne ekran görüntüsü alınacak **tek bir akış**:

> Bağışçı kayıt formundan kaydolur ve haritadan konumunu seçer → talep oluşturma formundan acil kan talebi girilir → sistem **uyumluluk matrisine göre** uyumlu bağışçıları bulur, **Haversine** ile mesafeyi hesaplar, yarıçapı genişleterek arar ve sıralar → talep sayfasında **harita** (talep, bağışçılar, yarıçap dairesi) ve **mesafeye göre sıralı liste** görünür.

Ek olarak: eşleştirme algoritmasının **birim testleri geçiyor** ve **e-posta servisi çalışıyor** (örnek bir acil talep e-postası deneme kutusuna gönderilip ekran görüntüsü alınır).

### Vizede bilerek yapılmayanlar

| Konu | Vizede | Finalde |
| --- | --- | --- |
| Giriş / oturum | **Yok.** Bağışçı kaydı var; talep oluşturma ve talep sayfası giriş istemeden çalışır. Talepler seed'deki "demo talep eden" hesabına yazılır. | Giriş, JWT, rol kontrolü, "talebimi sadece ben görürüm" kuralı |
| E-posta | Servis kurulu, örnek e-posta deneme kutusuna gidiyor | Talep oluşunca eşleşen bağışçılara otomatik gönderim, e-postadan kabul/ret |
| Mesafe | Haversine ile süzme + en yakın 5 aday için OSRM yol mesafesi (25 Ekim'de vizeye alındı; "harita API'si ile mesafe" gereksinimi) | – |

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
8. **25 Ekim akşamı:** Herkes işini PR olarak açmış olur. Yetişmeyen iş puanı en düşükten başlayarak kesilir (önce H3 → liste yerine harita açılır pencereleri; sonra M3 → sabit 50 km yarıçap) ve raporda "gelecek plan"a yazılır.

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
  end
  subgraph W1["22–23 Ekim"]
    F2[F2 API istemcisi]
  end
  subgraph W2["23–25 Ekim"]
    F4[F4 Bağışçı kayıt sayfası]
    F6[F6 Talep oluştur]
    H2[H2 Sonuç haritası]
    F7[F7 Talep detayı sayfası]
    H3[H3 Sıralı bağışçı listesi]
    T2[T2 Uçtan uca demo]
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
  H1 --> H2
  B6 --> B7
  M4 --> B7
  B6 --> F6
  F2 --> F7
  H2 --> F7
  B7 --> F7
  F7 --> H3
  F4 --> T2
  F6 --> T2
  F7 --> T2
  N1 --> T2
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

## Deniz: Frontend (13 sa)

| Kod | Görev | Ayrıntı | Puan | Önce bitmeli | Son tarih | Saat | Pay |
| --- | --- | --- | --- | --- | --- | --- | --- |
| F1 | Frontend iskeleti | Vite + React + TypeScript + Tailwind + shadcn/ui + React Router (kütüphane modu), sayfa düzeni, üst menü; workspace'e ekleme | **10** | – | ✅ | 3 | %5,2 |
| F2 | API istemcisi | Axios + TanStack Query, `/api` proxy'si, hata mesajını gösterme. Oturum (AuthContext) finalde. | 8 | F1 | ✅ | 2 | %3,5 |
| F4 | Bağışçı kayıt sayfası | Ad, e-posta, şifre, kan grubu, haritadan konum → `POST /api/auth/register` | **9** | F2, H1, B3 | ✅ | 4 | %7,0 |
| F7 | Talep detayı sayfası | Talep bilgileri, harita (H2) ve liste (H3) yerleşimi | **9** | F2, H2, B7 | **25 Ekim** (harita yerleşimi kaldı) | 2 | %3,5 |
| H3 | Sıralı bağışçı listesi | Talep detayında sıra, ad, kan grubu, mesafe | 6 | F7 | ✅ | 2 | %3,5 |

## Eda: Eşleştirme motoru ve harita (12,5 sa)

| Kod | Görev | Ayrıntı | Puan | Önce bitmeli | Son tarih | Saat | Pay |
| --- | --- | --- | --- | --- | --- | --- | --- |
| M1 | Kan grubu uyumluluk matrisi | `COMPATIBILITY` ve `getCompatibleDonorTypes()` (`backend/src/services/matching/compatibility.ts`, kan grubu tipi `@bdm/shared`'den) | **10** | – | ✅ | 1,5 | %2,6 |
| M2 | Haversine mesafe | İki koordinat arası km (`calculateDistance`) | 8 | – | ✅ | 1 | %1,7 |
| M4 | `findMatches` ana fonksiyonu | Uyumluluk + müsaitlik süzgeci, mesafe, Barış'ın M3'üyle yarıçap, sıralama; veritabanından bağımsız saf fonksiyon. M3 gelmeden sabit 50 km ile başlanabilir. | **10** | M1, M3, T1 | ✅ | 2 | %3,5 |
| H1 | Haritadan konum seçme | Leaflet bileşeni: tıkla, işaret koy, koordinatı forma ver | **9** | F1 | ✅ | 4 | %7,0 |
| H2 | Sonuç haritası | Talep (kırmızı), bağışçılar (mavi), yarıçap dairesi | **9** | H1 | **24 Ekim** | 4 | %7,0 |

> M1, M2 ve M4 Express'e ve veritabanına bağlı değil; Eda kimseyi beklemeden başlayabilir.

## Barış: Testler, yarıçap genişletme, e-posta ve talep oluşturma (13,5 sa)

| Kod | Görev | Ayrıntı | Puan | Önce bitmeli | Son tarih | Saat | Pay |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | Eşleştirme birim testleri | Vitest: 8 kan grubu, Haversine doğruluğu, yarıçap. **Koddan önce**, `CLAUDE.md`'deki tablodan yazılır. | **9** | – | ✅ | 2,5 | %4,3 |
| M3 | Yarıçap genişletme | 5 → 10 → 25 → 50 km, K = 3 × ünite. `backend/src/services/matching/radius.ts` içinde saf fonksiyon; T1'deki yarıçap testlerini geçer. Eda'nın M4'ü bunu kullanır. | 6 | M2 (ya da Haversine'in imzası) | ✅ | 2 | %3,5 |
| N1 | E-posta servisi | Nodemailer; Ethereal deneme kutusuna örnek "acil kan talebi" e-postası (kan grubu, hastane, aciliyet); rapor için ekran görüntüsü | 7 | B1 | ✅ | 3 | %5,2 |
| F6 | Talep oluştur sayfası | Kan grubu, ünite, hastane, aciliyet, haritadan konum → `POST /api/requests` → talep detayına geçiş | **9** | F2, H1, B6 | **24 Ekim** | 4 | %7,0 |
| T2 | Uçtan uca demo ve ekran görüntüleri | Kayıt → talep → harita ve liste akışını baştan sona deneme; rapor için numaralı ekran görüntüleri | 7 | F4, F6, F7 | **25 Ekim** | 2 | %3,5 |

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
| **25 Ekim (Paz) akşamı** | Entegrasyon desteği | **F7**, **H3** ✅ | Entegrasyon desteği | **T2** |
| **25 Ekim akşamı** | Herkesin vize işi PR'da | | | |
| **26–31 Ekim** | Hata düzeltme, rapor, ekran görüntüleri | | | |
| **1 Kasım akşamı** | Kod dondurulur | | | |

Kalın yazılanlar o gün **bitmesi** gereken görevlerdir.

---

## Final sunumuna kalanlar

Vizeden sonra yapılacaklar. Kişiler **öneridir**, vize sonrası yeniden konuşulacak.

| Sıra | Görev | Ayrıntı | Saat | Önerilen kişi |
| --- | --- | --- | --- | --- |
| 1 | Giriş, JWT ve rol kontrolü (B3'ün kalanı) | `POST /api/auth/login`, `GET /api/auth/me`, korumalı uçlar, talep eden kaydı | 3 | Ömer |
| 2 | Oturum ve giriş sayfası (F2'nin kalanı + F3) | AuthContext, korumalı sayfalar, giriş formu | 4 | Deniz |
| 3 | Taleplerin sahibine kapatılması | Talepler gerçek kullanıcıya yazılır, başkasının talebi 404 | 1 | Ömer |
| 4 | ~~M5 OSRM yol mesafesi~~ | 25 Ekim'de vizeye alındı ve yapıldı (Ömer) | – | – |
| 5 | N3 Eşleşenlere otomatik e-posta | Talep oluşunca en iyi K bağışçıya gönderim, `notifications` kaydı | 4 | Barış |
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

Rapor yükü iş dağılımına sayılmaz, herkes kendi alanını yazar. Şablon: CEN317 Interim Report (İngilizce). Vizede bilerek yapılmayanlar (giriş, otomatik e-posta) "5. Future Improvements" bölümünde **plan olarak** anlatılır.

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
