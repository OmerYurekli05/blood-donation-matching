# Kurulum Rehberi (Windows)

Bu rehber projeyi Windows bilgisayarda sıfırdan çalıştırmak isteyenler içindir. Yalnızca denemek istiyorsan Docker yeterli: [README](../README.md#quick-start). Geliştirmek için adımları sırayla uygula. Docker indirmesi ve bir yeniden başlatma dahil toplamda 45–60 dakika sürer, iyi bir internet bağlantısında yapman iyi olur.

Editör olarak **Visual Studio Code** öneriyoruz. Git işlemleri terminal komutlarıyla anlatılır; hangi editörü kullanırsan kullan aynı şekilde çalışır.

---

## 1. Repoya eriş

Repo herkese açıktır; indirmek ve çalıştırmak için davet ya da GitHub hesabı gerekmez. Değişiklik önermek istersen repoyu kendi hesabına kopyala (**Fork**) ve Pull Request aç: [CONTRIBUTING.md](../CONTRIBUTING.md).

---

## 2. Git'i kur

Önce Git zaten kurulu mu bak. **Başlat** menüsüne `PowerShell` yaz ve aç, sonra şunu çalıştır:

```powershell
git --version
```

`git version 2.xx...` gibi bir çıktı geldiyse 3. adıma geç. Hata verdiyse kur:

1. https://git-scm.com/download/win adresinden **64-bit Git for Windows Setup** dosyasını indir.
2. Kurulumu çalıştır. **Bütün ekranlarda varsayılan seçenekleri bırakıp Next'e bas**, en sonda Install.
3. PowerShell'i **kapatıp yeniden aç** ve `git --version` komutunu tekrar dene.

---

## 3. Git'e adını tanıt (bir kere yapılır)

PowerShell'de, kendi bilgilerinle:

```powershell
git config --global user.name "GitHub kullanıcı adın"
git config --global user.email "GitHub hesabındaki e-posta adresin"
```

Bu bilgiler commit'lerinde görünür. E-posta, GitHub hesabındaki adresle aynı olmalı, yoksa commit'ler profilinde görünmez.

---

## 4. Node.js 24 LTS'i kur

Projenin backend'i ve frontend'i Node.js ile çalışır. PowerShell'de önce kurulu mu bak:

```powershell
node -v
```

`v24.11.0` veya daha yeni bir 24.x sürümü görüyorsan 5. adıma geç. Hata verdiyse ya da sürüm 24.11.0'dan küçükse:

```powershell
winget install --id OpenJS.NodeJS.LTS -e
```

`winget` çalışmazsa https://nodejs.org adresinden **LTS** sürümünün Windows Installer'ını (`.msi`) indirip varsayılan seçeneklerle kur. Kurulumdan sonra PowerShell'i kapatıp aç ve `node -v` ile kontrol et.

**PowerShell betik iznini aç (bir kere yapılır).** Windows'ta PowerShell betikleri varsayılan olarak kapalıdır ve editör terminalinde `npm` yazınca *"running scripts is disabled on this system"* hatası verir. PowerShell'de (yönetici gerekmez):

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

Onay sorarsa `Y` yaz. Sonra yeni bir PowerShell açıp `npm -v` ile kontrol et, bir sürüm numarası görmelisin.

---

## 5. Docker Desktop'ı kur (veritabanı için)

Herkes PostgreSQL veritabanını kendi bilgisayarında Docker ile çalıştırır. **Ortak tek bir veritabanı kullanmıyoruz**, çünkü herkesin tablo değişiklikleri birbirininkini bozar.

1. **WSL2'yi kur.** **Başlat**'a `PowerShell` yaz, sağ tıkla, **Yönetici olarak çalıştır**'ı seç ve şunu yapıştır:

   ```powershell
   wsl --install --no-distribution
   ```

2. **Docker Desktop'ı kur.** Normal bir PowerShell'de:

   ```powershell
   winget install --id Docker.DockerDesktop -e --source winget
   ```

   İndirme yaklaşık 600 MB. Sonunda Windows yönetici onayı ister, **Evet** de. `winget` çalışmazsa https://www.docker.com/products/docker-desktop adresinden indir.

3. **Bilgisayarı yeniden başlat.** **Başlat → Güç → Yeniden başlat** kullan. "Kapat → Aç" yetmeyebilir. Bu adımı atlarsan Docker çalışmaz.
4. **Docker Desktop'ı aç.** Kullanım koşullarını kabul et. Hesap açman istenirse **Skip** ile geçebilirsin. Sol altta yeşil **Engine running** yazısını bekle.
5. Kontrol et:

   ```powershell
   docker run --rm hello-world
   ```

   Çıktıda **Hello from Docker!** görüyorsan tamamdır.

> **"Virtualization not enabled" ya da "WSL2 is unable to start" hatası alırsan:** Önce bilgisayarı gerçekten yeniden başlattığından emin ol. Hâlâ çıkıyorsa yönetici PowerShell'de `bcdedit /set hypervisorlaunchtype auto` çalıştırıp tekrar yeniden başlat. O da olmazsa BIOS'ta sanallaştırma (Intel VT-x / AMD SVM) kapalıdır, gruba yaz.
>
> **Docker hiç çalışmazsa yedek yol:** https://neon.tech adresinden ücretsiz hesap aç, bir proje oluştur ve verdiği bağlantı adresini `backend/.env` dosyasındaki `DATABASE_URL`'e yaz. Neon veritabanı sadece senin, başkasıyla paylaşma.

---

## 6. Visual Studio Code'u kur

1. https://code.visualstudio.com adresine git ve Windows sürümünü indir.
2. İndirilen dosyayı çalıştır ve kurulumu tamamla.

---

## 7. Repoyu bilgisayarına indir (klonla)

PowerShell'de:

```powershell
cd ~\Documents
git clone https://github.com/OmerYurekli05/blood-donation-matching.git
```

İlk seferde GitHub'a giriş yapman için bir tarayıcı penceresi açılabilir. **Sign in with your browser** seçeneğini seç ve onayla. Bunu bir kere yaparsın, sonra hatırlanır.

Bitince repo `Belgeler\blood-donation-matching` klasöründe olur.

---

## 8. Projeyi VS Code'da aç

1. VS Code'u aç.
2. Üst menüden **File → Open Folder** seç.
3. `Belgeler\blood-donation-matching` klasörünü seç.

Sol tarafta `README.md`, `docs`, `backend`, `frontend` gibi dosya ve klasörleri görüyorsan tamamdır.

**Terminali açmak için:** üst menüden **Terminal → New Terminal** seç ya da `` Ctrl+` `` tuşlarına bas (`` ` `` tuşu, Esc'nin altındadır). Bu terminal doğrudan proje klasöründe açılır. Bundan sonraki bütün komutları bu terminalde çalıştır.

### Önerilen eklentileri kur

Repoda projenin ihtiyaç duyduğu eklentilerin listesi var (`.vscode/extensions.json`). VS Code bu listeyi okur.

1. Proje ilk açıldığında sağ altta **"Do you want to install the recommended extensions?"** diye bir bildirim çıkar. **Install** (ya da **Install All**) butonuna bas.
2. Bildirim çıkmadıysa ya da kapattıysan: sol menüden **Extensions** ekranını aç (`Ctrl+Shift+X`), arama kutusuna `@recommended` yaz ve listedeki eklentilerin hepsini kur.

| Eklenti | Ne işe yarar |
| --- | --- |
| ESLint | Şüpheli kodu işaretler (kullanılmayan değişken, unutulmuş `await`) |
| Prettier | Kaydederken kodu otomatik biçimlendirir |
| Tailwind CSS IntelliSense | Tailwind sınıflarını tamamlar ve önizler |
| Prisma | `schema.prisma` dosyasında renklendirme, tamamlama, biçimlendirme |
| Vitest | Testleri editörün kenarından tek tıkla çalıştırır |
| Pretty TypeScript Errors | TypeScript hata mesajlarını okunur hale getirir |
| Error Lens | Hataları satırın yanında gösterir |
| DotENV | `.env` dosyalarını renklendirir |
| REST Client | `.http` dosyasından API'ye istek atıp backend'i test etmeyi sağlar |
| Docker / Container Tools | Veritabanı konteynerini editörden görmeyi sağlar |
| GitHub Pull Requests | PR açma ve inceleme işlerini editörden yapmayı sağlar |
| Markdown Mermaid | `docs/` içindeki diyagramları önizlemede gösterir |

### Veritabanını başlat

Docker Desktop açıkken, proje klasöründeki terminalde:

```powershell
docker compose up -d db
```

İlk seferde PostgreSQL indirilir (~150 MB). Kontrol için `docker ps` çalıştır, listede `blood-donation-db` görünmeli. Bilgisayarı her açtığında önce Docker Desktop'ı aç; veritabanı onunla birlikte kendiliğinden başlar (`restart: unless-stopped`). Başlamadıysa `docker compose up -d db` komutunu tekrar çalıştır.

> **Not (D1):** `docker-compose.yml` artık API (`api`) ve arayüzü (`web`) de içerir. Komutun sonundaki `db` yalnızca veritabanını açar; geliştirmede API ve arayüz `npm run dev` ile çalışır. `db` olmadan `docker compose up -d` yazarsan API ve arayüz de Docker'da açılır ve `npm run dev` "port already in use" hatası verir; o durumda `docker compose stop api web`. Bütün sistemi Node kurmadan tek komutla denemek için README'deki "Docker ile tek komutla çalıştırma" bölümüne bak.

### Paketleri kur ve uygulamayı başlat

Bir kere yapılır:

```powershell
npm install
copy backend\.env.example backend\.env
```

`backend/.env` içindeki `JWT_SECRET` değerini uzun ve rastgele bir metinle değiştir. Sonra veritabanı tablolarını kur (Docker açık olmalı):

```powershell
npm run db:setup
```

`git pull` sonrası biri veritabanı şemasını değiştirdiyse (`backend/prisma/migrations` içinde yeni klasör geldiyse) bu komutu tekrar çalıştır.

Uygulamayı başlatmak için `npm run dev`. Tarayıcıda `http://localhost:4000/api/health` adresi `{"status":"ok", ...}` göstermeli. Durdurmak için terminalde `Ctrl+C`.

---

## 9. Yeni bir branch aç

Değişiklik yapacaksan `main` üzerinde çalışma, yeni bir branch aç:

```powershell
git switch -c <branch-adın>
```

`git branch` komutunda başında `*` olan, şu anki branch'tir. Bu repoya doğrudan yazma yetkisi yalnızca repo sahibindedir; göndermek için önce repoyu GitHub'da **Fork** ile kendi hesabına kopyala ve klonlarken kendi fork'unun adresini kullan.

---

## 10. Günlük çalışma akışı

### Çalışmaya başlamadan önce

`main`'e eklenen son değişiklikleri kendi branch'ine al:

```powershell
git checkout <branch-adın>
git pull origin main
```

### Değişikliklerini kaydet ve gönder

```powershell
git status
git add .
git commit -m "feat: kısa açıklama"
git push origin <branch-adın>
```

- `git status`: neleri değiştirdiğini gösterir.
- `git add .`: bütün değişiklikleri commit'e hazırlar.
- `git commit -m "..."`: değişiklikleri bir mesajla kaydeder.
- `git push`: GitHub'a gönderir.

Commit mesajları: `feat:` yeni özellik, `fix:` hata düzeltme, `docs:` doküman, `test:` test. Ayrıntılar [CONTRIBUTING.md](../CONTRIBUTING.md) dosyasında.

### İşin bitince: Pull Request (PR) aç

1. https://github.com/OmerYurekli05/blood-donation-matching adresine git.
2. Üstte çıkan sarı **Compare & pull request** butonuna bas. Çıkmadıysa **Pull requests → New pull request** seç, `base: main` ← `compare: <branch-adın>` olarak ayarla.
3. Açıklama şablonunu doldur ve **Create pull request** bas.
4. İncelenip onaylanınca merge edilir.

---

## Gerçek e-posta (Gmail)

Geliştirmede `backend/.env` içindeki `SMTP_USER` ve `SMTP_PASS` boş bırakıldığında e-postalar otomatik olarak **Ethereal** deneme kutusuna gider ve önizleme bağlantısı geliştirme ortamında terminale yazılır. Gerçek posta kutularına e-posta göndermek (ör. sunum demosu) veya `NODE_ENV=production` ve `EMAIL_MODE=send` ile çalışmak için Gmail SMTP yapılandırması gerekir; `EMAIL_MODE=log` iken SMTP bilgisi gerekmez.

> **Not:** Render'ın ücretsiz planında SMTP portları (25, 465, 587) kapalıdır ([YAYIN.md](YAYIN.md)). Gerçek e-posta gönderimi yerel bilgisayardan veya SMTP'ye izin veren bir sunucudan yapılır.

### 1. Google hesabında 2 adımlı doğrulamayı aç

1. Google Hesabı yönetim ekranına git: https://myaccount.google.com/security
2. **Google'da oturum açma** altında **2 Adımlı Doğrulama** seçeneğini etkinleştir.

### 2. Uygulama şifresi (App Password) oluştur

Normal Gmail şifresi SMTP bağlantısında çalışmaz; 16 haneli **Uygulama Şifresi** gerekir.

1. 2 adımlı doğrulama açıkken **Uygulama şifreleri** sayfasına git: https://myaccount.google.com/apppasswords
2. Uygulama adı olarak örneğin `Kan Bagisi Sistemi` yaz ve **Oluştur**'a bas.
3. Ekranda çıkan 16 karakterlik şifreyi kopyala (aradaki boşlukları silerek tek parça yazabilirsin). Bu şifre bir daha gösterilmez; yalnızca yerel `backend/.env` dosyasına yaz, **asla repoya commit etme**.

### 3. `backend/.env` ayarlarını doldur

```dotenv
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=ornek@gmail.com
SMTP_PASS=xxxxxxxxxxxxxxxx
SMTP_FROM="Kan Bağışı Sistemi" <ornek@gmail.com>
```

- `SMTP_FROM` boş bırakılırsa sistem otomatik olarak `SMTP_USER` adresini gönderen olarak kullanır.
- Gmail, oturum açılan `SMTP_USER` hesabından farklı bir alan adına ait `From` adresini reddeder veya gönderen adresini otomatik olarak `SMTP_USER` ile değiştirir. Bu nedenle `SMTP_FROM` içindeki e-posta adresi `SMTP_USER` ile eşleşmelidir.
- E-postalardaki kabul/ret linkleri `APP_URL` (veya tanımlıysa `API_URL`) üzerinden üretilir.

### 4. Gönderimi test et

Proje kök klasöründe:

```powershell
npm run email:demo -w @bdm/backend -- --to alici@ornek.com
```

`--to` parametresi verilmezse örnek e-posta doğrudan `SMTP_USER` adresine gönderilir.

### Günlük sınır ve spam notu

- **Günlük gönderim sınırı:** Standart ücretsiz Gmail hesaplarında günlük sınır yaklaşık **~500 e-posta/gün** (Google Workspace hesaplarında ~2.000) civarındadır. Test ve demo sırasında bu sınırı aşmamaya dikkat et.
- **Spam klasörü:** İlk gönderimler, özellikle konu satırındaki aciliyet ifadeleri veya yerel `localhost` bağlantıları nedeniyle **Spam / Gereksiz** klasörüne düşebilir. Gelen kutusunda görünmezse Spam klasörünü kontrol et, **"Spam değil"** olarak işaretle ve hem HTML hem düz metin içeriğinin düzgün göründüğünü doğrula.

---

## Canlı demo

Uygulamanın internetteki sürümü Render'dadır; `main`'e birleşen her değişiklik kendiliğinden yayınlanır. Adres, demo hesaplar ve ücretsiz planın sınırları (ilk açılış ~1 dakika, canlı sürümde e-posta gitmez): [YAYIN.md](YAYIN.md). Kendi bilgisayarında geliştirirken buna dokunman gerekmez.

## Sık karşılaşılan sorunlar

| Sorun | Çözüm |
| --- | --- |
| `git` komutu tanınmıyor | Git kurulduktan sonra PowerShell'i ve VS Code'u kapatıp yeniden aç. |
| `git push` izin hatası veriyor | Bu repoya doğrudan yazma yetkin yok. Repoyu fork'la ve kendi kopyana gönder. |
| `git pull origin main` sonrası "CONFLICT" yazıyor | Aynı dosyanın aynı yerini iki kişi değiştirmiş. Editörde çakışan dosyayı aç, hangi satırların kalacağını seç, sonra `git add .` ve `git commit` yap. Emin değilsen ekibe yaz. |
| Yanlışlıkla `main` üzerinde değişiklik yaptın (henüz commit etmedin) | `git checkout <branch-adın>` ile kendi branch'ine geç, değişiklikler seninle gelir. |
| `.env` dosyası | Asla commit edilmez. `.env.example` dosyasını kopyalayıp adını `.env` yap ve kendi değerlerini yaz. |
| `npm` "running scripts is disabled on this system" diyor | 4. adımdaki `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` komutunu çalıştır, terminali yeniden aç. |
| `docker` ya da `node` komutu tanınmıyor | Kurulumdan önce açılmış terminaller yeni programları görmez. Terminali (gerekirse VS Code'u) kapatıp yeniden aç. |
| Docker "Virtualization not enabled" / "WSL2 is unable to start" diyor | 5. adımdaki nottaki sırayı izle: yeniden başlat → `bcdedit` → BIOS. Olmazsa Neon'a geç. |
| `docker compose up -d db` "cannot connect to the Docker daemon" diyor | Docker Desktop açık değil. Aç ve "Engine running" yazısını bekle. |
| `docker compose up -d db` "port 5432 is already allocated" diyor | Bilgisayarda başka bir PostgreSQL çalışıyor. Onu kapat ya da gruba yaz. |
| `npm run dev` "port 4000 / 5173 already in use" diyor | Docker'da `api` ya da `web` açık kalmış: `docker compose stop api web`. |

---

## Mesafe deneyi (M9)

OSRM ile Haversine karşılaştırmasını yeniden ölçmek için repo kökünde çalıştır:

```powershell
npm run experiment:distance -w @bdm/backend
```

Betik elle çalıştırılır ve veritabanı gerektirmez. Varsayılan olarak genel OSRM sunucusuna bağlanır. Başka bir OSRM sunucusu kullanmak için terminalde `OSRM_URL` ayarlanabilir. İstekler sırayla ve aralarında en az 1100 ms olacak şekilde gönderilir.

Komut, [CSV ham verisini](mesafe-deneyi/mesafe-deneyi.csv) ve [rapor özetini](mesafe-deneyi/mesafe-deneyi.md) yeniden yazar. Ölçüm tarihi ve sunucu gecikmesi her çalıştırmada değişebilir.
