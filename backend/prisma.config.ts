import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma 7: bağlantı adresi schema.prisma'da değil burada.
// DATABASE_URL yoksa da `prisma generate` çalışabilsin diye boş metne düşer;
// migrate gibi veritabanına bağlanan komutlar o durumda açık bir hata verir.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
