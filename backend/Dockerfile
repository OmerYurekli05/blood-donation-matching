# API imajı (D1). Build bağlamı kök dizindir: docker compose ya da
# docker build -f backend/Dockerfile .
FROM node:24-alpine
# Prisma'nın migration motoru Alpine'de OpenSSL ister.
RUN apk add --no-cache openssl
WORKDIR /app

# Önce yalnızca bağımlılık dosyaları: kaynak değişince npm ci yeniden çalışmaz.
# postinstall (prisma generate) şemayı istediği için prisma klasörü de burada kopyalanır.
COPY package.json package-lock.json .npmrc tsconfig.base.json ./
COPY shared/package.json shared/
COPY frontend/package.json frontend/
COPY backend/package.json backend/prisma.config.ts backend/
COPY backend/prisma backend/prisma
RUN npm ci

COPY shared shared
COPY backend backend

EXPOSE 4000
# Açılışta bekleyen migration'lar uygulanır, sonra API başlar.
CMD ["sh", "-c", "npm run db:setup -w @bdm/backend && npm run start -w @bdm/backend"]
