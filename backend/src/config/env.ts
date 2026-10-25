import { existsSync } from "node:fs";
import { resolve } from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

// backend/.env veya çalışma dizinindeki .env'i yükle
const envCandidates = [
  resolve(process.cwd(), ".env"),
  resolve(process.cwd(), "backend/.env"),
  resolve(import.meta.dirname, "../../.env"),
];
const envFile = envCandidates.find((p) => existsSync(p));
if (envFile) {
  dotenv.config({ path: envFile });
} else {
  dotenv.config();
}

// Ortam değişkenleri başlangıçta bir kez doğrulanır; eksik ya da hatalıysa sunucu açılmaz.
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(1),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().optional(),
  // Yol mesafesi servisi (M5). Varsayılan, OSRM projesinin herkese açık deneme sunucusu.
  OSRM_URL: z.url().default("https://router.project-osrm.org"),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  const missing = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n  ");
  throw new Error(`backend/.env eksik ya da hatalı:\n  ${missing}\n.env.example dosyasına bakın.`);
}

export const env = parsed.data;
