# Teknoloji Seçimi

Ekipçe 17 Ekim 2026'da kararlaştırıldı. Etkileşimli karşılaştırma sayfası: https://claude.ai/artifact/4oS83UuXrEBbFjAX579s22

## Seçerken kullanılan ölçütler

1. **Sektör standardı:** Şirketlerde en çok kullanılan, iş ilanlarında en çok aranan araçlar.
2. **Yapay zekâ ile uyum:** Kod yapay zekâ desteğiyle yazılacağı için, yapay zekânın en çok örnek gördüğü ve en az hata yaptığı araçlar.
3. **Hataları erken yakalama:** Yapay zekânın yanlış kodunu çalıştırmadan, yazarken yakalayan araçlar (TypeScript, Zod).
4. **Bizi üzmeyecek olan:** Kurulumu dertsiz, ücretsiz, kredi kartı istemeyen, Windows'ta sorunsuz çalışan araçlar.

Ekip sıfırdan dil öğrenmeyecek, yapay zekâ ile ilerleyecek; bu yüzden öğrenme zorluğu ölçüt değildir.

## Özet

| Katman | Seçim |
| --- | --- |
| Backend dili ve çatısı | **TypeScript · Node.js + Express** |
| Frontend | **React + TypeScript + Vite** |
| Sayfa yönlendirme | **React Router (kütüphane modu)** |
| Ortak tipler ve doğrulama kuralları | **npm workspaces + shared/ paketi** |
| Görünüm ve hazır bileşenler | **Tailwind CSS + shadcn/ui** |
| Form ve veri doğrulama | **Zod + React Hook Form** |
| Frontend'den API'ye istek | **TanStack Query + Axios** |
| Harita | **Leaflet + OpenStreetMap (react-leaflet)** |
| Mesafe hesabı | **Haversine süzgeci + en yakın 5 için OSRM (Haversine yedekli)** |
| Veritabanı | **PostgreSQL** |
| Veritabanı erişimi (ORM) | **Prisma** |
| Giriş ve kimlik doğrulama | **JWT + bcryptjs** |
| E-posta bildirimi | **Nodemailer + Gmail SMTP (geliştirmede Ethereal)** |
| Test | **Vitest** |
| Kod düzeni | **ESLint + Prettier** |
| Kodda kullanılacak dil (değişken ve fonksiyon adları) | **İngilizce adlar** |

## Sürüm kuralı

Prisma, Tailwind, ESLint ve Zod'un son ana sürümlerinde ayar dosyaları ve kurulum değişti. Yapay zekâ eski sürüme göre kod yazabilir ve "neden çalışmıyor" diye yarım gün kaybedilir. Bu yüzden:

1. Sürümler `package.json` içinde tam sabitlenir (`npm install --save-exact`, kökte `.npmrc` ile `save-exact=true`).
2. Kullanılan sürümler kurulumdan sonra `CLAUDE.md`'deki sürüm tablosuna yazılır.
3. Kurulum ya da ayar hatasında yapay zekâya "bu paketin **bizim sürümümüzün** resmi dokümanına göre yaz" denir.

## Ortam notları

- **Veritabanı:** Herkes PostgreSQL'i kendi bilgisayarında Docker ile çalıştırır. Docker Desktop (WSL2) sorun çıkarırsa o kişi kendine ücretsiz bir [Neon](https://neon.tech) veritabanı açar. **Ortak tek bir veritabanı kullanılmaz:** herkesin migration'ı birbirininkini bozar.
- **Şifreleme:** `bcrypt` yerine `bcryptjs` kullanılır. Kod aynıdır, ama `bcrypt` native derleme ister ve Windows'ta sık kurulum hatası verir.
- **React Router:** Kütüphane modu kullanılır, framework modu değil. Yapay zekâ ikisini karıştırabilir.
- **OSRM:** Sadece en yakın 5 aday için, 3 sn zaman aşımıyla çağrılır; cevap yoksa Haversine değeri kullanılır.

---

## Backend dili ve çatısı

*Sunucu tarafı: kayıt/giriş, talepler, eşleştirmeyi çağırma, e-posta gönderme. Bu seçim aşağıdaki ORM, e-posta ve test seçeneklerini belirler.*

**Karar: TypeScript + Node.js + Express.** Frontend de TypeScript olacağı için ekip tek dille çalışır, aynı tipleri (ör. kan grubu, talep) iki tarafta paylaşırız. Express en yaygın ve en sade Node çatısı; yapay zekâ onu en iyi bilen çatı. TypeScript, yapay zekânın yazdığı koddaki hataların çoğunu daha çalıştırmadan gösterir.

**Seçilen: TypeScript · Node.js + Express** · Sektörde: Çok yaygın · Sorun riski: Düşük

- **Artıları:** Frontend ile aynı dil ve ortak tipler; Yapay zekânın en iyi bildiği backend yığını; Prisma, Zod, Vitest gibi araçlar TypeScript'e göre tasarlandı
- **Eksileri:** Express klasör düzeni dayatmaz, düzeni biz kurarız (planda hazır)

**Alternatifler**

| Seçenek | Ne zaman seçerdik | Neden seçmedik |
| --- | --- | --- |
| TypeScript · NestJS | Kurumsal TypeScript projelerinin standardı. Proje büyük ve uzun ömürlü olsaydı seçerdik. | Dekoratörler ve bağımlılık enjeksiyonu yüzünden kod uzar; Bu boyutta bir proje için ağır kalır |
| JavaScript · Node.js + Express | Önceki önerimdi. Tipsiz olduğu için yapay zekâ hataları ancak çalışınca ortaya çıkar. | Yanlış alan adı, eksik parametre gibi hatalar ancak çalışırken görülür |

## Frontend

*Kullanıcının gördüğü web arayüzü: giriş, kayıt, talep oluştur, talep detayı, bağışçı paneli.*

**Karar: React + TypeScript + Vite.** React dünyada en çok kullanılan arayüz kütüphanesi ve yapay zekânın en iyi bildiği. Vite, React projelerini başlatmanın bugünkü standart yolu; çok hızlı ve sade. Backend'i zaten ayrı yazdığımız için Next.js gibi daha büyük bir çatıya gerek yok.

**Seçilen: React + TypeScript + Vite** · Sektörde: Çok yaygın · Sorun riski: Düşük

- **Artıları:** Harita için hazır react-leaflet; Bileşen yapısı görev dağılımıyla birebir örtüşüyor (sayfa = kişi); Backend ile ortak tipler
- **Eksileri:** Sadece arayüz kütüphanesi; yönlendirme, form gibi parçaları ayrı ekleriz (aşağıda seçili)

**Alternatifler**

| Seçenek | Ne zaman seçerdik | Neden seçmedik |
| --- | --- | --- |
| Next.js (React + TypeScript) | React'in tam yığın çatısı. Backend'i de onun içinde yazsaydık seçerdik. | Ayrı Express backend ile birlikte gereksiz karmaşıklık; Sunucu/istemci bileşen ayrımı yapay zekâyı da sık şaşırtır |
| Vue 3 + TypeScript + Vite | React'e güçlü bir alternatif, özellikle Asya ve Avrupa'da yaygın. | React'e göre daha az kaynak ve kütüphane; Planlar React'e göre yazıldı |
| Angular | Kurumsal projelerde yaygın. Büyük ve uzun ömürlü bir kurumsal uygulama olsaydı seçerdik. | En ağır ve en çok kod isteyen seçenek |

## Sayfa yönlendirme

*Giriş, kayıt, talep detayı gibi sayfalar arasında geçiş ve giriş yapmamış kullanıcıyı engelleme.*

**Karar: React Router (kütüphane modu).** React'te sayfa yönlendirmenin standardı. Son sürümünde iki kullanım biçimi var: tam çatı (framework) modu ve klasik kütüphane modu. Vite + ayrı backend yapımız için **kütüphane modu** doğru olan. Yapay zekâ ikisini karıştırabildiği için bu, CLAUDE.md'ye açıkça yazılır.

**Seçilen: React Router (kütüphane modu)** · Sektörde: Çok yaygın · Sorun riski: Düşük

- **Artıları:** Korumalı sayfa (giriş yapmadan açılmaz) kurmak kolay; En çok örnek
- **Eksileri:** Framework moduyla karıştırılmamalı (CLAUDE.md'de not olacak)

**Alternatifler**

| Seçenek | Ne zaman seçerdik | Neden seçmedik |
| --- | --- | --- |
| TanStack Router | Tip güvenliği en üst düzeyde olsun istersek seçerdik. | Daha az kaynak, kurulumu daha karmaşık |

## Ortak tipler ve doğrulama kuralları

*Frontend ve backend aynı kuralları (kan grubu listesi, talep formu alanları) nasıl paylaşacak?*

**Karar: npm workspaces ile bir `shared/` paketi.** Repo `backend/`, `frontend/` ve `shared/` olarak üç pakete ayrılır. Zod şemaları ve kan grubu sabiti `shared/` içinde bir kere yazılır, iki taraf da oradan alır. Bu kurulmazsa "ortak tipler" artısı kâğıt üzerinde kalır ve iki taraf zamanla birbirinden ayrılır. Express ve frontend iskeletleri kurulurken birlikte kurulur, ayrı bir görev değildir.

**Seçilen: npm workspaces + shared/ paketi** · Sektörde: Çok yaygın · Sorun riski: Düşük

- **Artıları:** Kural ve tip tek yerde; Backend bir alanı değiştirince frontend hemen hata verir; Tek npm install ile her şey kurulur
- **Eksileri:** Kök klasörde bir package.json ve birkaç ayar daha

**Alternatifler**

| Seçenek | Ne zaman seçerdik | Neden seçmedik |
| --- | --- | --- |
| Tipleri iki tarafa ayrı ayrı yazmak | En basit yol. | İki taraf zamanla birbirinden ayrılır, hatalar entegrasyonda çıkar |
| OpenAPI şemasından kod üretmek | Backend ve frontend farklı dillerde olsaydı seçerdik. | Ek araç ve üretim adımı, bu boyutta gereksiz |

## Görünüm ve hazır bileşenler

*Sayfaların nasıl görüneceği ve buton, form, tablo, açılır menü gibi parçalar.*

**Karar: Tailwind CSS + shadcn/ui.** Tailwind bugün en popüler CSS yaklaşımı. shadcn/ui, Tailwind ile yazılmış hazır bileşenleri (buton, form, tablo, diyalog) projeye kopyalar; şık ve tutarlı görünür, istediğimiz gibi değiştirebiliriz. Yapay zekâ ikisini de çok iyi biliyor.

**Seçilen: Tailwind CSS + shadcn/ui** · Sektörde: Çok yaygın · Sorun riski: Düşük

- **Artıları:** Profesyonel görünüm hazır gelir, raporda ekran görüntüleri iyi durur; Bileşen kodu projede, istediğimiz gibi değiştiririz; Mobil uyum kolay (finalde lazım)
- **Eksileri:** Kurulumda birkaç komut fazla

**Alternatifler**

| Seçenek | Ne zaman seçerdik | Neden seçmedik |
| --- | --- | --- |
| Sadece Tailwind CSS | Hazır bileşen istemezsek. | Buton, form, tablo gibi parçaları kendimiz tasarlarız |
| Material UI (MUI) | Google'ın Material tasarımı. Yönetim paneli ağırlıklı bir uygulama olsaydı seçerdik. | Ağır, özelleştirmesi zahmetli; Her MUI sitesi birbirine benzer |
| Bootstrap | Uzun yıllar standarttı, bugün yeni projelerde azalıyor. | Eskimiş görünüm; React ile entegrasyonu Tailwind kadar doğal değil |

## Form ve veri doğrulama

*Kayıt ve talep formlarında girilen verilerin kontrolü (boş alan, geçerli kan grubu, ünite sayısı vb.).*

**Karar: Zod + React Hook Form.** Zod ile bir kuralı bir kere yazarız ("kan grubu şu 8 değerden biri olmalı"), hem frontend formu hem backend aynı kuralı kullanır. Böylece iki taraf birbiriyle çelişmez. React Hook Form, React'te form yazmanın bugünkü standardı.

**Seçilen: Zod + React Hook Form** · Sektörde: Çok yaygın · Sorun riski: Düşük

- **Artıları:** Kural bir kere yazılır, frontend ve backend paylaşır; TypeScript tipleri kurallardan otomatik çıkar; Hata mesajları Türkçe yazılabilir
- **Eksileri:** İki küçük kütüphane daha

**Alternatifler**

| Seçenek | Ne zaman seçerdik | Neden seçmedik |
| --- | --- | --- |
| Yup + Formik | Birkaç yıl önceki standart, yeni projelerde yerini Zod'a bırakıyor. | Formik artık pek güncellenmiyor |
| Elle kontrol | Kütüphane kullanmadan if'lerle kontrol. | Frontend ve backend kuralları zamanla birbirinden ayrılır; Kontrol unutulan alan hata çıkarır |

## Frontend'den API'ye istek

*Sayfaların backend'den veri çekmesi ve göndermesi (talepler, eşleşmeler, profil).*

**Karar: TanStack Query + Axios.** Axios istekleri gönderir; TanStack Query yükleniyor/hata durumlarını, önbelleği ve veri yenilemeyi kendisi yönetir. Talep detayı sayfasında eşleşmelerin yenilenmesi gibi işler tek satıra iner.

**Seçilen: TanStack Query + Axios** · Sektörde: Çok yaygın · Sorun riski: Düşük

- **Artıları:** Yükleniyor ve hata durumları hazır; Veri önbelleklenir, sayfalar arası hızlı geçiş; Finaldeki canlı durum için periyodik yenileme kolay
- **Eksileri:** Başta bir kavram daha

**Alternatifler**

| Seçenek | Ne zaman seçerdik | Neden seçmedik |
| --- | --- | --- |
| Sadece Axios | En sade yol. Sayfa sayısı çok az olsaydı yeterdi. | Yükleniyor/hata durumları her sayfada elle yazılır |
| Tarayıcının fetch'i | Hiç kütüphane yok. | Token ekleme, hata yakalama her istekte tekrar |

## Harita

*Konum seçme ve sonuç haritası (Eda). Hocanın zorunlu gereksinimlerinden biri.*

**Karar: Leaflet + OpenStreetMap (react-leaflet ile).** Açık kaynak haritaların standardı; ücretsiz, API anahtarı ya da kredi kartı istemiyor. İşaretçi, yarıçap dairesi ve tıklayınca konum alma birkaç satır. Finaldeki Nominatim ve OSRM de aynı ekosistemden.

**Seçilen: Leaflet + OpenStreetMap (react-leaflet)** · Sektörde: Çok yaygın · Sorun riski: Düşük

- **Artıları:** Tamamen ücretsiz, hesap ve anahtar yok; İhtiyacımız olan her şey (işaretçi, daire, tıklama) hazır
- **Eksileri:** Görünüm Google Haritalar kadar parlak değil

**Alternatifler**

| Seçenek | Ne zaman seçerdik | Neden seçmedik |
| --- | --- | --- |
| MapLibre GL | Vektör tabanlı modern haritalar. Görsel olarak çok iddialı bir harita isteseydik seçerdik. | Harita stili ve karo kaynağı ayarı uğraştırır |
| Google Maps JavaScript API | En tanıdık harita. Ticari bir ürün olsaydı düşünürdük. | Faturalandırma hesabı ve kredi kartı şart; API anahtarının gizli tutulması gerekir |

## Mesafe hesabı

*Talep ile bağışçılar arası mesafe. Zorunlu gereksinim: "harita API'si kullanılarak mesafe hesaplanması".*

**Karar: Haversine ile süz, en yakın 5 bağışçı için OSRM'den yol mesafesi al, OSRM cevap vermezse Haversine değerini göster. Vizede.** Haversine bir formül, harita API'si değil; hoca vize raporunda "harita API'si ile mesafe" şartını karşılanmamış sayabilir. OSRM bir harita yönlendirme API'si ve bu şartı birebir karşılar. Yedek çok küçük bir iş: OSRM 3 saniye içinde cevap vermezse ya da hata verirse Haversine değeri kullanılır (~10–15 satır). Demo günü OSRM çökse bile akış durmaz. Ek iş ~2,5 saat (Eda, M5). Yetişmezse raporda bu plan açıkça yazılır.

**Seçilen: Haversine süzgeci + en yakın 5 için OSRM (Haversine yedekli)** · Sektörde: Yaygın yaklaşım · Sorun riski: Düşük

- **Artıları:** "Harita API'si ile mesafe" şartı vizede karşılanır; OSRM çökerse Haversine'e düşer, demo durmaz; Rapora iki aşamalı algoritma olarak güzel anlatılır
- **Eksileri:** Eda'ya ~2–3 saat ek iş; OSRM'nin ücretsiz demo sunucusu yoğun kullanıma uygun değil, sadece 5 aday için çağrılır

**Alternatifler**

| Seçenek | Ne zaman seçerdik | Neden seçmedik |
| --- | --- | --- |
| Vizede sadece Haversine, OSRM finalde | Vize çok sıkışırsa. Önceki önerimdi. | Hoca vizede gereksinimi karşılanmamış sayabilir |
| Vizeden itibaren OSRM | Hocanın gereksinim cümlesine en birebir uyan çözüm. | Yedeksiz: demo günü sunucu çökerse akış durur; Bütün adaylar için çağırmak sunucuyu zorlar, önce Haversine ile süzmek yine gerekir |
| PostGIS (veritabanında mesafe) | Konum sorgularını veritabanının kendisine yaptırmak. Binlerce bağışçı olsaydı seçerdik. | Eda'nın algoritmayı kendi yazması ve test etmesi azalır, rapordaki algoritma bölümü zayıflar; Prisma ile kullanımı ham SQL gerektirir |

## Veritabanı

*Kullanıcılar, bağışçılar, talepler, eşleşmeler, bildirimler.*

**Karar: PostgreSQL. Herkes Docker ile kendi bilgisayarında çalıştırır; Docker sorun çıkaran kişi kendine ücretsiz bir Neon veritabanı açar.** Tablolarımız birbirine bağlı (talep → eşleşme → bağışçı), bu yüzden ilişkisel model doğru seçim. Docker Desktop Windows'ta WSL2 ister ve bazı bilgisayarlarda sorun çıkarır, yedek yol bu yüzden hazır. **Ortak tek bir veritabanı kullanılmaz:** herkesin migration'ı birbirininkini bozar.

**Seçilen: PostgreSQL** · Sektörde: Çok yaygın · Sorun riski: Düşük

- **Artıları:** Docker ile tek komutla çalışır (repoda hazır); Docker çalışmazsa Neon ile 2 dakikada ücretsiz bulut veritabanı; Finalde PostGIS ile konum özellikleri eklenebilir
- **Eksileri:** Docker Desktop WSL2 ister, bazı bilgisayarlarda sorun çıkarır (yedek yol: Neon)

**Alternatifler**

| Seçenek | Ne zaman seçerdik | Neden seçmedik |
| --- | --- | --- |
| MySQL | Derslerde ve eski projelerde çok yaygın. | Bu projede PostgreSQL'e göre bir avantajı yok, konum desteği daha zayıf |
| MongoDB | Belge tabanlı (NoSQL). Veri yapısı çok değişken olsaydı seçerdik. | Verimiz ilişkisel, ilişkileri elle yönetmek gerekir; Raporda ER diyagramı anlamını yitirir |

## Veritabanı erişimi (ORM)

*Kodun veritabanıyla nasıl konuşacağı. Backend seçimine bağlı.*

**Karar: Prisma.** TypeScript dünyasının en yaygın ORM'i. Tek bir okunur şema dosyasından tabloları ve TypeScript tiplerini üretir; yanlış alan adı yazmak imkânsız hale gelir. Migration ve seed araçları hazır, şema dosyası rapora da doğrudan konur.

**Seçilen: Prisma** · Sektörde: Çok yaygın · Sorun riski: Düşük

- **Artıları:** Şemadan otomatik tipler; Görsel veri tarayıcısı (Prisma Studio) ile tabloları görmek kolay
- **Eksileri:** Çok karmaşık sorgularda ham SQL'e inmek gerekebilir

**Alternatifler**

| Seçenek | Ne zaman seçerdik | Neden seçmedik |
| --- | --- | --- |
| Drizzle ORM | SQL'e daha yakın, yeni nesil TypeScript ORM'i. SQL yazmayı seviyorsak seçerdik. | Prisma'ya göre daha az kaynak |
| TypeORM | NestJS ile sık kullanılır. | Tip güvenliği Prisma'dan zayıf, bakımı yavaşladı |

## Giriş ve kimlik doğrulama

*Kayıt, giriş, rol kontrolü (bağışçı / talep eden).*

**Karar: JWT + bcryptjs.** Frontend ve backend ayrı uygulamalar olduğunda standart yöntem. Şifreler bcrypt algoritmasıyla güvenli saklanır, girişte bir token verilir, her istek o token'la gelir. Paket olarak **bcryptjs** seçtik: `bcrypt` paketi derleme ister ve Windows'ta sık kurulum hatası verir, `bcryptjs` saf JavaScript ve kodu aynı.

**Seçilen: JWT + bcryptjs** · Sektörde: Çok yaygın · Sorun riski: Düşük

- **Artıları:** Her dilde aynı mantık; Rol bilgisi token'ın içinde; Windows'ta derleme gerektirmez
- **Eksileri:** Token süresi ve saklama yeri doğru ayarlanmalı (planda var); bcryptjs, bcrypt'ten biraz yavaş (bu projede fark edilmez)

**Alternatifler**

| Seçenek | Ne zaman seçerdik | Neden seçmedik |
| --- | --- | --- |
| JWT + bcrypt (native) | Çok yüksek trafikli bir sistemde hız için seçerdik. | Native derleme ister, Windows'ta ve yeni Node sürümlerinde kurulum hatası verebilir |
| Oturum çerezi (session) | Frontend ve backend aynı adreste olsaydı daha doğal olurdu. | Farklı adreslerde çerez ayarları uğraştırır |
| Hazır servis (Firebase Auth, Clerk) | Şifre sıfırlama, Google ile giriş gibi özellikleri hızlıca istesek seçerdik. | Kullanıcılar bizim veritabanımızın dışında kalır; Raporda "kendimiz ne yaptık" kısmı zayıflar |

## E-posta bildirimi

*Eşleşen bağışçılara giden e-posta (Barış). Zorunlu gereksinim.*

**Karar: Nodemailer + Gmail SMTP, geliştirmede Ethereal.** Node'da e-posta göndermenin standardı. Gmail uygulama şifresiyle ücretsiz ve alan adı gerektirmeden çalışır. Geliştirme sırasında Ethereal'in sahte gelen kutusunu kullanırız, kimseye yanlışlıkla gerçek e-posta gitmez.

**Seçilen: Nodemailer + Gmail SMTP (geliştirmede Ethereal)** · Sektörde: Çok yaygın · Sorun riski: Düşük

- **Artıları:** Ücretsiz, alan adı ve kart gerekmez; Denemeler güvenli
- **Eksileri:** Gmail'in günlük gönderim sınırı var (demo için fazlasıyla yeterli); Spam klasörüne düşebilir

**Alternatifler**

| Seçenek | Ne zaman seçerdik | Neden seçmedik |
| --- | --- | --- |
| Resend (e-posta API'si) | Ürün yayına çıkacak olsaydı seçerdik. | Kendi alan adını doğrulamadan sadece kendi adresine gönderebilir |

## Test

*Özellikle eşleştirme algoritmasının testleri (Eda). Raporda "testler geçiyor" ekran görüntüsü olacak.*

**Karar: Vitest.** TypeScript ile ek ayar gerektirmeden çalışır ve Vite'ın kardeşi olduğu için frontend'de de aynı araçla test yazılabilir. Yazımı Jest ile neredeyse aynı, yani Jest örnekleri de işe yarar. TypeScript seçtiğimiz için Jest'e göre daha dertsiz.

**Seçilen: Vitest** · Sektörde: Çok yaygın · Sorun riski: Düşük

- **Artıları:** TypeScript doğrudan çalışır, ayar yok; Frontend ve backend aynı araç; Hızlı, okunur çıktı
- **Eksileri:** Jest'e göre biraz daha yeni

**Alternatifler**

| Seçenek | Ne zaman seçerdik | Neden seçmedik |
| --- | --- | --- |
| Jest | Yıllardır JavaScript testinin standardı. JavaScript seçilseydi önerirdim. | TypeScript ve modern modüllerle ek ayar ister |

## Kod düzeni

*Dört kişinin (ve yapay zekânın) yazdığı kodun aynı biçimde görünmesi.*

**Karar: ESLint + Prettier.** Prettier kodu kaydederken otomatik biçimlendirir; ESLint şüpheli kodu (kullanılmayan değişken, unutulmuş await) işaretler. Herkesin kodu aynı görünür, PR incelemesinde biçim tartışması olmaz. Vite ve şablonlar ikisini de hazır getirir.

**Seçilen: ESLint + Prettier** · Sektörde: Çok yaygın · Sorun riski: Düşük

- **Artıları:** Editörde kaydederken otomatik düzeltme; PR'larda sadece gerçek değişiklikler görünür
- **Eksileri:** İlk kurulumda birkaç ayar dosyası

**Alternatifler**

| Seçenek | Ne zaman seçerdik | Neden seçmedik |
| --- | --- | --- |
| Biome | İkisini tek araçta birleştiren yeni nesil araç. | Daha az eklenti ve kaynak |
| Araç kullanmamak | Her şeyi elle düzenlemek. | Dört farklı biçim, PR'larda gereksiz değişiklik kalabalığı |

## Kodda kullanılacak dil (değişken ve fonksiyon adları)

*Commit mesajları ve yorumlar Türkçe olabilir, buradaki soru kodun kendisi.*

**Karar: İngilizce adlar.** Sektörde standart. Rapor İngilizce olduğu için ekteki kod parçalarıyla uyumlu durur. Kütüphaneler İngilizce olduğu için kod karışık dilde görünmez. Yapay zekâ da İngilizce adlarla daha tutarlı kod üretir.

**Seçilen: İngilizce adlar** · Sektörde: Standart · Sorun riski: Düşük

- **Artıları:** Rapor ve kod ekleri tutarlı; Yapay zekâ ile daha tutarlı sonuç
- **Eksileri:** Yok denecek kadar az

**Alternatifler**

| Seçenek | Ne zaman seçerdik | Neden seçmedik |
| --- | --- | --- |
| Türkçe adlar | Örnek: eslesmeBul, kanGrubu, musaitMi. | ç, ş, ğ kullanılamaz, adlar garip görünür; İngilizce raporla tutarsız |

