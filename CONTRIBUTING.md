# Katkı kuralları

## Branch düzeni

- `main` her zaman çalışan branch'tir. **Doğrudan push yok**, yalnızca Pull Request ile birleştirme.
- Herkes kendi branch'inde çalışır.

## Günlük akış

```bash
git checkout <branch>
git pull origin main          # main'deki güncellemeleri al
# ... çalış ...
git add .
git commit -m "feat: haversine mesafe fonksiyonu"
git push origin <branch>
```

Sonra GitHub'da `<branch> → main` Pull Request aç. En az 1 ekip arkadaşı inceledikten sonra merge edilir.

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
