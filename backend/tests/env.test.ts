import { describe, expect, it } from "vitest";
import { envSchema } from "../src/config/env.ts";

const BASE_ENV = {
  DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/blood_donation",
  JWT_SECRET: "test-secret-value",
};

describe("Ortam Değişkeni Doğrulaması (N2)", () => {
  it("development ortamında SMTP_USER ve SMTP_PASS boşken geçer ve APP_URL varsayılanını atar", () => {
    const result = envSchema.safeParse({
      ...BASE_ENV,
      NODE_ENV: "development",
      SMTP_USER: "",
      SMTP_PASS: "",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.APP_URL).toBe("http://localhost:5173");
      expect(result.data.NODE_ENV).toBe("development");
    }
  });

  it("NODE_ENV=production iken SMTP_USER ve SMTP_PASS yoksa açık hata verir", () => {
    const result = envSchema.safeParse({
      ...BASE_ENV,
      NODE_ENV: "production",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path.join("."));
      expect(paths).toContain("SMTP_USER");
      expect(paths).toContain("SMTP_PASS");
    }
  });

  it("NODE_ENV=production iken yalnızca boşluk içeren SMTP bilgileri reddedilir", () => {
    const result = envSchema.safeParse({
      ...BASE_ENV,
      NODE_ENV: "production",
      SMTP_USER: "   ",
      SMTP_PASS: "app-pass-16chars",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path.join("."));
      expect(paths).toEqual(["SMTP_USER"]);
      expect(result.error.issues[0].message).toContain("SMTP_USER");
    }
  });

  it("NODE_ENV=production iken SMTP_USER ve SMTP_PASS doluysa geçer", () => {
    const result = envSchema.safeParse({
      ...BASE_ENV,
      NODE_ENV: "production",
      SMTP_HOST: "smtp.gmail.com",
      SMTP_PORT: "587",
      SMTP_USER: "ornek@gmail.com",
      SMTP_PASS: "xxxxxxxxxxxxxxxx",
      APP_URL: "https://blood-donation-match.onrender.com",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.SMTP_USER).toBe("ornek@gmail.com");
      expect(result.data.APP_URL).toBe("https://blood-donation-match.onrender.com");
    }
  });

  it("X3: NODE_ENV=production iken EMAIL_MODE=log ise SMTP bilgisi olmadan geçer", () => {
    const result = envSchema.safeParse({
      ...BASE_ENV,
      NODE_ENV: "production",
      EMAIL_MODE: "log",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.EMAIL_MODE).toBe("log");
    }
  });

  it("X3: EMAIL_MODE varsayılanı send; tanımsız bir değer reddedilir", () => {
    const defaults = envSchema.safeParse(BASE_ENV);
    expect(defaults.success && defaults.data.EMAIL_MODE).toBe("send");

    const invalid = envSchema.safeParse({ ...BASE_ENV, EMAIL_MODE: "kapali" });
    expect(invalid.success).toBe(false);
  });

  it("APP_URL geçersiz bir URL olduğunda hata verir", () => {
    const result = envSchema.safeParse({
      ...BASE_ENV,
      APP_URL: "not-a-valid-url",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path.join("."));
      expect(paths).toContain("APP_URL");
    }
  });
});
