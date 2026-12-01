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
export const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(4000),
    CORS_ORIGIN: z.string().default("http://localhost:5173"),
    APP_URL: z.url().default("http://localhost:5173"),
    API_URL: z.url().optional(),
    DATABASE_URL: z.string().min(1),
    JWT_SECRET: z.string().min(1),
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().positive().optional(),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    SMTP_FROM: z.string().optional(),
    // "send": e-posta gönderilir (SMTP_USER/SMTP_PASS doluysa o sunucu, değilse Ethereal deneme kutusu).
    // "log": e-posta gönderilmez, yalnızca sunucu günlüğüne yazılır. SMTP portları kapalı olan
    // ortamlar içindir (Render ücretsiz planı, X3); eşleşmeler yine "notified" olur.
    EMAIL_MODE: z.enum(["send", "log"]).default("send"),
    OSRM_URL: z.url().default("https://router.project-osrm.org"),
    // Yalnızca vekil sunucu arkasında (Render) "true" yapılır; bkz. app.ts.
    TRUST_PROXY: z.stringbool().default(false),
  })
  .superRefine((data, ctx) => {
    // Günlük modunda e-posta gönderilmediği için SMTP bilgisi gerekmez.
    if (data.NODE_ENV === "production" && data.EMAIL_MODE === "send") {
      if (!data.SMTP_USER?.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["SMTP_USER"],
          message:
            "NODE_ENV=production iken SMTP_USER zorunludur (Ethereal üretim ortamında kullanılamaz).",
        });
      }
      if (!data.SMTP_PASS?.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["SMTP_PASS"],
          message:
            "NODE_ENV=production iken SMTP_PASS zorunludur (Ethereal üretim ortamında kullanılamaz).",
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  const missing = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n  ");
  throw new Error(`backend/.env eksik ya da hatalı:\n  ${missing}\n.env.example dosyasına bakın.`);
}

export const env = parsed.data;
