# GitHub Actions CI (C1), şimdilik pasif

`ci.yml` her PR'da ve `main`'e her birleştirmede `postgres:16` servisiyle şunları çalıştırır: `npm ci`, `db:setup`, `db:seed`, `typecheck`, `lint`, `format:check`, `test` ve frontend derlemesi.

Dosya bilerek `.github/workflows/` dışında duruyor: GitHub yalnızca o klasördeki iş akışlarını çalıştırır. Bu yüzden şu an hiçbir push ya da PR'da çalışmaz ve Actions kotası harcanmaz.

## Açmak için

1. Push edecek kişi gh token'ına `workflow` yetkisi ekler (yoksa GitHub iş akışı dosyasını reddeder):

   ```bash
   gh auth refresh -h github.com -s workflow
   ```

2. Dosyayı taşıyıp PR açar:

   ```bash
   git mv .github/ci-pasif/ci.yml .github/workflows/ci.yml
   ```

3. İsteğe bağlı: README'nin başlığının altına rozet eklenir:

   ```markdown
   [![CI](https://github.com/OmerYurekli05/blood-donation-matching/actions/workflows/ci.yml/badge.svg)](https://github.com/OmerYurekli05/blood-donation-matching/actions/workflows/ci.yml)
   ```

4. İsteğe bağlı: Settings → Branches → `main` kuralına "Require status checks to pass" ile `check` işi eklenir.

Özel repoda GitHub Actions'ın aylık ücretsiz dakika kotası vardır; bir çalıştırma birkaç dakika sürer.
