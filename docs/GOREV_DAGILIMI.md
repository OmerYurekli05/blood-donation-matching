# Görev Dağılımı

Ekipçe 17 Ekim 2026'da kararlaştırıldı. Saatler kaba tahmindir; yüzde, görevin **vize toplamı (78,5 saat)** içindeki payıdır. Rapor yazımı bu hesaba dahil değildir (bkz. [Rapor](#rapor)).

## Ekip

| Kişi | GitHub | Branch | Alan | Vize yükü |
| --- | --- | --- | --- | --- |
| Ömer | [OmerYurekli05](https://github.com/OmerYurekli05) | `omer` | Backend ve veritabanı | 26 sa · %33 |
| Deniz | [denizsevdi](https://github.com/denizsevdi) | `deniz` | Frontend | 17 sa · %22 |
| Eda | [edabassbayan](https://github.com/edabassbayan) | `eda` | Eşleştirme motoru ve harita | 18,5 sa · %24 |
| Barış | [barisay0](https://github.com/barisay0) | `baris` | Bildirim ve talep akışı | 17 sa · %22 |

## Vize hedefi (kod 1 Kasım akşamı dondurulur)

Vizede raporun "Mevcut durum" bölümüne ekran görüntüsü alınacak kadar çalışan **tek bir ana akış** yeterlidir:

> Bağışçı kaydolur ve haritadan konumunu seçer → talep eden talep oluşturur → sistem uyumlu bağışçıları bulup mesafeye göre sıralar → eşleşen bağışçılara e-posta gider → talep sayfasında harita ve sıralı liste görünür.

Hocanın üç zorunlu gereksinimi (harita ile mesafe, uyumluluk matrisine göre eşleştirme, bildirim) bu akışla karşılanır.

---

## Ömer: Backend ve veritabanı (26 sa)

| Kod | Görev | Ayrıntı | Alan | Saat | Pay |
| --- | --- | --- | --- | --- | --- |
| B1 | Express iskeleti | Klasör yapısı, CORS, hata yakalama middleware'i, sağlık kontrolü ucu | Kurulum | 3 | %3,8 |
| B9 | Docker Compose ve ortam dosyaları | `docker-compose.yml` ve `.env.example` hazır; README'ye çalıştırma adımları | Kurulum | 0,5 | %0,6 |
| B2 | Prisma şeması ve migration | users, donors, blood_requests, matches, notifications tabloları ve enum'lar | Veritabanı | 3 | %3,8 |
| M6 | Seed verisi | Adana çevresinde 20 sahte bağışçı, birkaç talep eden hesap | Veritabanı | 1 | %1,3 |
| B8 | API sözleşmesi | Her uç nokta için istek/yanıt örnekleri. **19 Ekim'de dondurulur.** | Backend | 1 | %1,3 |
| B3 | Kayıt, giriş, JWT | bcrypt ile şifre, token üretimi, `/auth/me` | Backend | 5 | %6,4 |
| B4 | Rol kontrolü | donor / requester middleware'i | Backend | 1,5 | %1,9 |
| B5 | Bağışçı uç noktaları | Profil okuma/güncelleme, konum, müsaitlik anahtarı | Backend | 3 | %3,8 |
| B6 | Talep uç noktaları | Talep oluştur, kendi taleplerini listele, detay | Backend | 4 | %5,1 |
| B7 | Eşleştirmeyi talebe bağlama | Talep oluşunca `findMatches` çağrılır, sonuç `matches` tablosuna yazılır, bildirim tetiklenir; `/requests/:id/matches` | Backend | 4 | %5,1 |

## Deniz: Frontend (17 sa)

| Kod | Görev | Ayrıntı | Alan | Saat | Pay |
| --- | --- | --- | --- | --- | --- |
| F1 | Frontend iskeleti | Vite + React + Tailwind + React Router, sayfa düzeni ve üst menü | Kurulum | 3 | %3,8 |
| F2 | API istemcisi ve oturum | Axios istemcisi, AuthContext, korumalı sayfalar | Frontend | 4 | %5,1 |
| F3 | Giriş sayfası | Form, hata mesajları, role göre yönlendirme | Frontend | 2 | %2,5 |
| F4 | Kayıt sayfası | Rol seçimi; bağışçıysa kan grubu ve haritadan konum (Eda'nın bileşeni) | Frontend | 4 | %5,1 |
| F7 | Talep detayı sayfası | Harita ve liste yerleşimi, talep bilgileri | Frontend | 2 | %2,5 |
| H3 | Sıralı bağışçı listesi | Talep detayında mesafe ve durumla liste bileşeni | Frontend | 2 | %2,5 |

## Eda: Eşleştirme motoru ve harita (18,5 sa)

| Kod | Görev | Ayrıntı | Alan | Saat | Pay |
| --- | --- | --- | --- | --- | --- |
| M1 | Kan grubu uyumluluk matrisi | `COMPATIBILITY` sabiti ve `getCompatibleDonorTypes()` | Eşleştirme | 1,5 | %1,9 |
| M2 | Haversine mesafe | İki koordinat arası km | Eşleştirme | 1 | %1,3 |
| M3 | Yarıçap genişletme | 5 → 10 → 25 → 50 km, K = 3 × ünite | Eşleştirme | 2 | %2,5 |
| M4 | `findMatches` ana fonksiyonu | Süzgeç + mesafe + yarıçap + mesafeye göre sıralama; veritabanından bağımsız saf fonksiyon | Eşleştirme | 2 | %2,5 |
| T1 | Eşleştirme birim testleri | Jest: 8 kan grubu, mesafe doğruluğu, yarıçap | Test | 4 | %5,1 |
| H1 | Haritadan konum seçme | Leaflet bileşeni: tıkla, işaret koy, koordinatı forma ver | Harita | 4 | %5,1 |
| H2 | Sonuç haritası | Talep (kırmızı), bağışçılar (mavi), yarıçap dairesi | Harita | 4 | %5,1 |

## Barış: Bildirim ve talep akışı (17 sa)

| Kod | Görev | Ayrıntı | Alan | Saat | Pay |
| --- | --- | --- | --- | --- | --- |
| N1 | E-posta servisi | Nodemailer, Gmail uygulama şifresi, gönderim fonksiyonu | Bildirim | 3 | %3,8 |
| N2 | E-posta şablonu | HTML şablon: kan grubu, hastane, mesafe, aciliyet | Bildirim | 2 | %2,5 |
| N3 | Eşleşenlere bildirim gönderme | En iyi K bağışçıya e-posta, `notifications` kaydı | Bildirim | 3 | %3,8 |
| F6 | Talep oluştur sayfası | Kan grubu, ünite, hastane, aciliyet, konum (Eda'nın harita bileşeniyle) | Frontend | 4 | %5,1 |
| F5 | Bağışçı paneli | Profil, müsaitlik anahtarı, son bağış tarihi | Frontend | 3 | %3,8 |
| T2 | Uçtan uca test ve demo provası | Kayıt → talep → eşleşme → e-posta akışı, rapor için ekran görüntüleri | Test | 2 | %2,5 |

---

## Bağımlılıklar: kim kimi bekliyor

Paralel çalışabilmek için şu sıralamaya dikkat edin:

| Önce bitmeli | Kim | Bekleyen |
| --- | --- | --- |
| API sözleşmesi (B8) ve Prisma şeması (B2), **19 Ekim** | Ömer | Herkes |
| Frontend iskeleti (F1) ve API istemcisi (F2) | Deniz | Barış (F5, F6) |
| Haritadan konum seçme bileşeni (H1) | Eda | Deniz (F4), Barış (F6) |
| `findMatches` (M4) | Eda | Ömer (B7) |
| E-posta servisi (N1–N3) | Barış | Ömer (B7) |

- **Eşleştirme motoru saf fonksiyondur:** `findMatches(request, donors)` → sıralı liste. Veritabanını bilmez, bu yüzden Eda backend'i beklemeden yazıp test edebilir.
- **Frontend sahte veriyle başlar:** API sözleşmesi dondurulduktan sonra sayfalar örnek verilerle yazılır, backend hazır olunca gerçek uçlara bağlanır.

## Takvim

| Tarih | Ne olacak |
| --- | --- |
| 17–19 Ekim | Herkes kurulumu bitirir ([KURULUM.md](KURULUM.md)). Şema ve API sözleşmesi yazılıp **19 Ekim'de dondurulur.** Frontend iskeleti kurulur. |
| 20–26 Ekim | Herkes kendi görevlerini yazar. **26 Ekim:** ilerleme kontrolü, gerekirse kesinti. |
| 27–30 Ekim | Entegrasyon: frontend gerçek API'ye bağlanır, uçtan uca akış denenir, ekran görüntüleri alınır. |
| 31 Ekim – 1 Kasım | Tampon gün. **1 Kasım akşamı kod dondurulur.** |
| 2–7 Kasım | Vize haftası, projeye dokunulmaz. |
| 8 Kasım | Rapor son kontrol (format, içindekiler, kaynakça, PDF). |
| 9 Kasım | Vize raporu teslimi. |

**26 Ekim'de geride kalınırsa kesme sırası:** Talep detayındaki sıralı liste sadeleşir (H3) → bağışçı paneli sadece müsaitlik anahtarına iner (F5) → kesilen her şey raporun "5. Future Improvements" bölümüne yazılır.

---

## Final sunumuna kalanlar

Vizeden sonra yapılacaklar. Kişiler **öneridir**, vize sonrası yeniden konuşulacak.

| Kod | Görev | Ayrıntı | Alan | Saat | Önerilen kişi |
| --- | --- | --- | --- | --- | --- |
| N4 | E-postadan kabul / ret | İmzalı link, kabul/ret uçları, `matches` durumunu güncelleme | Bildirim | 5 | Barış |
| N5 | Kabul/ret sonuç sayfası | Linke tıklayınca açılan teşekkür / bilgi sayfası | Bildirim | 1,5 | Barış |
| F9 | Bağışçı panelinde gelen talepler | Bağışçıya gelen taleplerin listesi ve durumları | Frontend | 2 | Barış |
| F8 | Mobil uyum ve görünüm | Tailwind kırılma noktaları, genel cila | Frontend | 3 | Deniz |
| X2 | Ağırlıklı puanlama ve uygunluk kuralları | Mesafe + tam grup + yanıt oranı; 90/120 gün, yaş 18–65 süzgeci | Eşleştirme | 4 | Eda |
| — | Çok dalgalı bildirim | Aciliyete göre 15/30/60 dk bekleme, yeterli kabul yoksa sıradaki bağışçılar | Eşleştirme / Bildirim | 6 | Eda + Barış |
| — | Push bildirimi | Firebase Cloud Messaging ile web push | Bildirim | 6 | Barış |
| X1 | Adresten konum bulma | Nominatim vekil ucu ve arama kutusu | Backend | 3 | Ömer |
| — | Talep durumu yönetimi | Talebi kapatma / iptal, `fulfilled` / `expired` geçişleri | Backend | 2 | Ömer |
| — | Gizlilik kuralı | Kabul edilene kadar telefon gizli, konum ~500 m'ye yuvarlanmış | Backend | 2 | Ömer |
| — | Admin paneli | Kullanıcı/talep tabloları, sahte talep silme, istatistikler | Backend + Frontend | 10 | Ömer + Deniz |
| — | Canlı durum | Socket.IO ile talep sayfasında anlık güncelleme | Backend + Frontend | 5 | Ömer + Deniz |
| — | Ana sayfa | Tanıtım, "Bağışçı ol" / "Acil talep" butonları | Frontend | 3 | Deniz |
| X3 | İnternette yayına alma | Render veya Railway'de demo | Kurulum | 3 | Ömer |
| — | Hata düzeltme, test, cila | Genel | Hepsi | ~8 | Herkes |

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
