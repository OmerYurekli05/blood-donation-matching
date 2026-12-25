# Katkı kuralları

Proje dersi için tamamlandı (Aralık 2026). Repo herkese açıktır: okuyabilir, çalıştırabilir ve [MIT lisansıyla](LICENSE) kullanabilirsin. `main` dalına yalnızca repo sahibi yazar; değişiklik önermek için repoyu fork'la ve Pull Request aç.

Aşağıdaki kurallar proje boyunca ekipte kullanıldı, yeni PR'lar için de geçerlidir.

## Branch düzeni

- `main` her zaman çalışan branch'tir. **Doğrudan push yok**, yalnızca Pull Request ile birleştirme.
- Ekipte herkes kendi branch'inde çalıştı; dışarıdan katkı için kendi fork'unda bir branch aç.

## Günlük akış

```bash
git checkout <branch>
git pull origin main          # main'deki güncellemeleri al
# ... çalış ...
git add .
git commit -m "feat: haversine mesafe fonksiyonu"
git push origin <branch>
```

Sonra GitHub'da `<branch> → main` Pull Request aç. En az 1 kişi inceledikten sonra merge edilir.

## CI

CI 12 Aralık 2026'da açıldı. Her PR'da ve `main`'e her push'ta çalışır. Birleştirmeden önce PR'ın CI sonucu yeşil olmalı.

[İş akışı](.github/workflows/ci.yml) depoyu alır, Node.js 24'ü hazırlar ve PostgreSQL 16 servisiyle şu adımları çalıştırır:

- `npm ci`: bağımlılıkları kurar.
- `npm run db:setup` ve `npm run db:seed`: migration'ları uygular ve örnek verileri yükler.
- `npm run typecheck`: tipleri kontrol eder.
- `npm run lint`: ESLint kontrolü yapar.
- `npm run format:check`: Prettier biçim kontrolü yapar.
- `npm test`: testleri çalıştırır.
- `npm run build -w @bdm/frontend`: frontend'i derler.

## Commit mesajları

| Önek | Kullanım |
| --- | --- |
| `feat:` | Yeni özellik |
| `fix:` | Hata düzeltme |
| `docs:` | Doküman / rapor |
| `test:` | Test ekleme |
| `refactor:` | Davranışı değiştirmeyen düzenleme |
| `chore:` | Yapılandırma, bağımlılık |

## Gizli bilgiler

`.env` dosyaları asla commit edilmez. Yeni bir ortam değişkeni eklediğinde `.env.example` dosyasını güncelle.
