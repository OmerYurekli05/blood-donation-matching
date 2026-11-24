# Arayüz imajı (D1): Vite geliştirme sunucusu. /api istekleri VITE_API_PROXY_TARGET adresine gider.
# Build bağlamı kök dizindir: docker compose ya da docker build -f frontend/Dockerfile .
FROM node:24-alpine
RUN apk add --no-cache openssl
WORKDIR /app

# Kök postinstall backend için prisma generate çalıştırır; şema bu yüzden kopyalanır.
COPY package.json package-lock.json .npmrc tsconfig.base.json ./
COPY shared/package.json shared/
COPY frontend/package.json frontend/
COPY backend/package.json backend/prisma.config.ts backend/
COPY backend/prisma backend/prisma
RUN npm ci

COPY shared shared
COPY frontend frontend

EXPOSE 5173
CMD ["npm", "run", "dev", "-w", "@bdm/frontend", "--", "--host", "0.0.0.0"]
