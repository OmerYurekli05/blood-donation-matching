# İnternette yayına alma (X3, Render)

Uygulama [Render](https://render.com) üzerinde üç parça olarak çalışır. Hepsi repodaki [`render.yaml`](../render.yaml) dosyasından tek seferde kurulur:

| Parça | Render'daki adı | Ne |
| --- | --- | --- |
| Veritabanı | `bdm-db` | PostgreSQL 16 |
| API | `blood-donation-49-api` | Express; açılışta migration'ları uygular |
| Arayüz | `blood-donation-49` | Vite derlemesi (statik site); `/api/*` istekleri API'ye aktarılır |

`main`'e her birleştirmede Render ikisini de kendiliğinden yeniden yayınlar.

## Ücretsiz planın sınırları (önemli)

- **E-posta gitmez, günlüğe yazılır.** Render ücretsiz web servislerinde 25, 465 ve 587 portlarını (SMTP) kapatır; Gmail ve Ethereal bu portları kullanır. Bu yüzden `render.yaml` API'yi `EMAIL_MODE=log` ile çalıştırır: e-postalar oluşturulur ama gönderilmez, alıcı ve konu Render'daki API günlüğüne (`[E-posta günlük modunda, gönderilmedi]`) yazılır. Eşleşmeler yine `notified` olur, bu sayede bağışçı **bağışçı panelinden** kabul / ret edebilir ve talep eden sonucu talep sayfasında görür; akışın tamamı canlıda denenebilir. Gerçek e-posta göstermek için yerel sürüm (Ethereal) kullanılır ya da API ücretli plana geçirilip `EMAIL_MODE` silinir ve `SMTP_USER` / `SMTP_PASS` (Gmail uygulama şifresi) girilir. (Günlük modu olmadan `NODE_ENV=production` iken API, SMTP bilgisi yoksa açılmaz.)
- **Uyku:** API 15 dakika istek almazsa uyur; sonraki ilk istek yaklaşık 1 dakika sürer. Sunumdan birkaç dakika önce siteyi bir kez açın.
- **Veritabanı süresi:** Ücretsiz PostgreSQL oluşturulduktan **30 gün sonra** sona erer, ardından 14 günlük ek süre vardır. Bu yüzden yayına almayı sunum tarihine yakın yapın. Hesap başına yalnızca bir ücretsiz veritabanı açılabilir.
- **Shell yok:** Ücretsiz planda sunucuda komut çalıştırılamaz; seed aşağıdaki gibi kendi bilgisayarınızdan çalıştırılır.
- **Zamanlanmış iş:** Süresi dolan talepleri kapatan iş (B17) API uyurken çalışmaz; API uyanınca devam eder.
- **Giriş sınırı ve IP:** API, Render'ın vekil sunucusunun arkasında çalıştığı için `TRUST_PROXY=true` ile gerçek istemci IP'sini `X-Forwarded-For` başlığından okur (`render.yaml`'da hazır). Bu olmadan giriş/kayıt sınırı (15 dakikada 20 istek) bütün ziyaretçiler için tek sayaçta birikir. Bilinen sınırlama: başlığı kendisi gönderen biri sınırı aşabilir; demo için kabul edilebilir.
- **OSRM:** Yol mesafesi OSRM'in herkese açık demo sunucusundan alınır. Yoğun kullanım için değildir; demo için yeterlidir. Cevap vermezse kuş uçuşu mesafe kullanılır.

Kaynak: [render.com/docs/free](https://render.com/docs/free) (Kasım 2026'da okundu; sınırlar değişebilir).

## Kurulum (bir kez, yaklaşık 20 dakika)

1. [render.com](https://render.com)'da GitHub hesabıyla oturum açın ve Render'ın bu repoya erişmesine izin verin.
2. **New → Blueprint** seçin, `blood-donation-matching` reposunu seçin. Render `render.yaml`'ı okur ve üç parçayı listeler.
3. **Onaylamadan önce** her parçanın planının **Free** olduğunu kontrol edin.
4. Render iki değer sorar (`sync: false`). İkisine de arayüzün adresini yazın: `https://blood-donation-49.onrender.com` (ad doluysa Render sonuna ek koyar; panelde görünen adresi kullanın).
   - `CORS_ORIGIN`
   - `APP_URL` (e-postadaki kabul/ret bağlantıları bu adrese gider)
5. **Apply** deyin. İlk kurulum birkaç dakika sürer. `JWT_SECRET`'ı Render kendisi üretir; gizli bilgi repoya girmez.
6. API'nin adresi `https://blood-donation-49-api.onrender.com` değilse `render.yaml`'daki `/api/*` yönlendirmesini o adresle değiştirip PR açın.

### Örnek verileri yükleme (seed)

1. Render panelinde `bdm-db` → **Connect** → **External Database URL** değerini kopyalayın. Bu adres gizlidir; repoya ya da sohbetlere yazmayın.
2. Kendi bilgisayarınızda, proje klasöründe (PowerShell):

   ```powershell
   $env:DATABASE_URL="<kopyaladığınız adres>"; npm run db:seed; Remove-Item Env:DATABASE_URL
   ```

   Bağlantı SSL hatası verirse adresin sonuna `?sslmode=require` ekleyip tekrar deneyin.
   Seed, `backend/.env` içindeki `JWT_SECRET`'ı da okur; dosya yoksa önce `backend/.env.example`'dan kopyalayın.
3. Demo hesaplar (şifre `Demo.Sifre1`): `demo.talep@seed.test` (talep eden), `ayse.yilmaz@seed.test` (bağışçı), `admin@seed.test` (yönetici).

## Kontrol listesi

- [ ] `https://blood-donation-49-api.onrender.com/api/health` → `{"status":"ok",...}`
- [ ] Arayüzde kayıt → giriş → talep oluşturma → eşleşme listesi ve harita
- [ ] Bir talep sayfasını yenileyince (`/requests/...`) 404 yerine uygulama açılıyor
- [ ] Talep oluşunca API günlüğünde `[E-posta günlük modunda, gönderilmedi]` satırları görünüyor; `ayse.yilmaz@seed.test` panelinde gelen talebi kabul edebiliyor
- [ ] `admin@seed.test` ile `/admin` paneli açılıyor
- [ ] `main`'e birleştirme sonrası yeni sürüm kendiliğinden yayınlanıyor
