# Kurulum Rehberi (Windows)

Bu rehber projeye katılan ekip arkadaşları içindir. Adımları sırayla uygula, toplamda 15–20 dakika sürer.

Editör olarak **Antigravity IDE** kullanıyoruz. VS Code kurmana gerek yok. Git işlemlerini editörden bağımsız olsun diye terminal komutlarıyla anlatıyoruz, böylece hangi editörü kullanırsan kullan aynı şekilde çalışır.

---

## 1. GitHub davetini kabul et

1. GitHub hesabınla giriş yap.
2. E-postana gelen davetteki **View invitation** bağlantısına tıkla ya da şu adrese git: https://github.com/OmerYurekli05/blood-donation-matching/invitations
3. **Accept invitation** butonuna bas.

> Repo gizli (private). Daveti kabul etmeden repo sayfası "404" gösterir. Davet 7 gün geçerlidir, süresi dolarsa Ömer'e yaz.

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

## 4. Antigravity IDE'yi kur

1. https://antigravity.google/download adresine git.
2. **Antigravity IDE** bölümünden Windows **x64** sürümünü indir. Bilgisayarın ARM işlemciliyse (ör. Snapdragon) ARM64 sürümünü seç.
3. İndirilen dosyayı çalıştır ve kurulumu tamamla.
4. İlk açılışta Google hesabınla giriş yapman istenebilir.

> Sayfada **App**, **IDE** ve **CLI** olmak üzere üç ayrı ürün var. Bize **IDE** lazım. CLI'yi kurma.

---

## 5. Repoyu bilgisayarına indir (klonla)

PowerShell'de:

```powershell
cd ~\Documents
git clone https://github.com/OmerYurekli05/blood-donation-matching.git
```

İlk seferde GitHub'a giriş yapman için bir tarayıcı penceresi açılabilir. **Sign in with your browser** seçeneğini seç ve onayla. Bunu bir kere yaparsın, sonra hatırlanır.

Bitince repo `Belgeler\blood-donation-matching` klasöründe olur.

---

## 6. Projeyi Antigravity'de aç

1. Antigravity IDE'yi aç.
2. Üst menüden **File → Open Folder** seç.
3. `Belgeler\blood-donation-matching` klasörünü seç.

Sol tarafta `README.md`, `CLAUDE.md`, `backend`, `frontend` gibi dosya ve klasörleri görüyorsan tamamdır.

**Terminali açmak için:** üst menüden **Terminal → New Terminal** seç ya da `` Ctrl+` `` tuşlarına bas (`` ` `` tuşu, Esc'nin altındadır). Bu terminal doğrudan proje klasöründe açılır. Bundan sonraki bütün komutları bu terminalde çalıştır.

### Önerilen eklentileri kur

Repoda projenin ihtiyaç duyduğu eklentilerin listesi var (`.vscode/extensions.json`). Antigravity ve VS Code bu listeyi okur.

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

---

## 7. Kendi branch'ine geç

Herkesin kendi branch'i var. Kendi branch adınla:

```powershell
git fetch origin
git checkout <branch-adın>
```

Örnek: `git checkout deniz`

Hangi branch'te olduğunu görmek için:

```powershell
git branch
```

Başında `*` olan, şu anki branch'tir. **`main` üzerinde çalışma.** Branch'in yoksa Ömer'e yaz.

---

## 8. Günlük çalışma akışı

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
4. Bir ekip arkadaşı inceleyip onaylayınca merge edilir.

---

## Sık karşılaşılan sorunlar

| Sorun | Çözüm |
| --- | --- |
| `git` komutu tanınmıyor | Git kurulduktan sonra PowerShell'i ve Antigravity'yi kapatıp yeniden aç. |
| Repo sayfası 404 veriyor | GitHub davetini kabul etmemişsin (1. adım). |
| `git push` izin hatası veriyor | Doğru GitHub hesabıyla giriş yaptığından ve daveti kabul ettiğinden emin ol. |
| `git pull origin main` sonrası "CONFLICT" yazıyor | Aynı dosyanın aynı yerini iki kişi değiştirmiş. Antigravity'de çakışan dosyayı aç, hangi satırların kalacağını seç, sonra `git add .` ve `git commit` yap. Emin değilsen ekibe yaz. |
| Yanlışlıkla `main` üzerinde değişiklik yaptın (henüz commit etmedin) | `git checkout <branch-adın>` ile kendi branch'ine geç, değişiklikler seninle gelir. |
| `.env` dosyası | Asla commit edilmez. `.env.example` dosyasını kopyalayıp adını `.env` yap ve kendi değerlerini yaz. |

---

## Antigravity sorun çıkarırsa

Repo editörden bağımsızdır. Antigravity'de bir sorun yaşarsan aynı klasörü VS Code (https://code.visualstudio.com) ile açabilirsin. Git komutları aynı kalır.
