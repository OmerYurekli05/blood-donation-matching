import { describe, expect, it } from "vitest";
import { AxiosError, AxiosHeaders } from "axios";
import { loginSchema, registerSchema, createRequestSchema } from "@bdm/shared";
import i18n from "@/i18n";
import {
  getApiErrorInfo,
  getZodErrorInfo,
  resolveTranslatableError,
  getApiErrorMessage,
} from "./errors";

function createMockAxiosError(status?: number, data?: unknown, code?: string) {
  const headers = new AxiosHeaders();
  const error = new AxiosError(
    "Request failed",
    code,
    undefined,
    undefined,
    status
      ? {
          data,
          status,
          statusText: "Error",
          headers,
          config: { headers },
        }
      : undefined,
  );
  return error;
}

describe("api/errors error resolution and translations", () => {
  it("translates known backend error codes in Turkish and English", async () => {
    const error = createMockAxiosError(401, {
      error: { code: "INVALID_CREDENTIALS", message: "E-posta veya şifre hatalı." },
    });

    const errorInfo = getApiErrorInfo(error);

    await i18n.changeLanguage("tr");
    expect(resolveTranslatableError(errorInfo, i18n.t)).toBe("E-posta veya şifre hatalı.");

    await i18n.changeLanguage("en");
    expect(resolveTranslatableError(errorInfo, i18n.t)).toBe("Invalid email or password.");
  });

  it("falls back to server message when error code is unknown or has no translation", async () => {
    const serverMessage = "Özel bir sunucu hata detayı.";
    const error = createMockAxiosError(400, {
      error: { code: "UNKNOWN_CUSTOM_CODE", message: serverMessage },
    });

    const errorInfo = getApiErrorInfo(error);

    await i18n.changeLanguage("tr");
    expect(resolveTranslatableError(errorInfo, i18n.t)).toBe(serverMessage);

    await i18n.changeLanguage("en");
    expect(resolveTranslatableError(errorInfo, i18n.t)).toBe(serverMessage);
  });

  it("handles client-side network error and timeout", async () => {
    const networkError = createMockAxiosError(undefined, undefined, "ERR_NETWORK");
    const timeoutError = createMockAxiosError(undefined, undefined, "ECONNABORTED");

    const networkInfo = getApiErrorInfo(networkError);
    const timeoutInfo = getApiErrorInfo(timeoutError);

    await i18n.changeLanguage("tr");
    expect(resolveTranslatableError(networkInfo, i18n.t)).toBe(
      "Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.",
    );
    expect(resolveTranslatableError(timeoutInfo, i18n.t)).toBe(
      "Sunucu yanıt vermedi. Lütfen tekrar deneyin.",
    );

    await i18n.changeLanguage("en");
    expect(resolveTranslatableError(networkInfo, i18n.t)).toBe(
      "Unable to connect to server. Please check your internet connection.",
    );
    expect(resolveTranslatableError(timeoutInfo, i18n.t)).toBe(
      "Server did not respond. Please try again.",
    );
  });

  it("translates Zod validation errors and updates across language switches", async () => {
    const emailParsed = loginSchema.safeParse({ email: "invalid", password: "123" });
    const passwordParsed = loginSchema.safeParse({ email: "valid@example.com", password: "" });

    const emailZodInfo = getZodErrorInfo(
      emailParsed.success ? undefined : emailParsed.error.issues[0],
      "Bilgileri kontrol edin.",
    );

    const passwordZodInfo = getZodErrorInfo(
      passwordParsed.success ? undefined : passwordParsed.error.issues[0],
      "Bilgileri kontrol edin.",
    );

    await i18n.changeLanguage("tr");
    expect(resolveTranslatableError(emailZodInfo, i18n.t)).toBe(
      "Geçerli bir e-posta adresi girin.",
    );
    expect(resolveTranslatableError(passwordZodInfo, i18n.t)).toBe("Şifre gerekli.");

    await i18n.changeLanguage("en");
    expect(resolveTranslatableError(emailZodInfo, i18n.t)).toBe(
      "Please enter a valid email address.",
    );
    expect(resolveTranslatableError(passwordZodInfo, i18n.t)).toBe("Password is required.");
  });

  describe("regression tests: server & validation fallbacks", () => {
    it("preserves the original server message when the response has an error message but no error code", async () => {
      const customServerMsg = "Kullanıcı hesabınız geçici olarak durdurulmuştur.";
      const errorWithoutCode = createMockAxiosError(400, {
        error: { message: customServerMsg },
      });

      const info = getApiErrorInfo(errorWithoutCode);
      expect(info.type).toBe("api");
      expect(info.key).toBe("");
      expect(info.fallback).toBe(customServerMsg);

      await i18n.changeLanguage("tr");
      expect(resolveTranslatableError(info, i18n.t)).toBe(customServerMsg);

      // Dil değiştirilse de sunucunun orijinal mesajı üzerine yazılmaz
      await i18n.changeLanguage("en");
      expect(resolveTranslatableError(info, i18n.t)).toBe(customServerMsg);

      // Top-level message formatı da kontrol edilir
      const topLevelError = createMockAxiosError(403, { message: "Yetkisiz erişim denemesi." });
      const topLevelInfo = getApiErrorInfo(topLevelError);
      expect(resolveTranslatableError(topLevelInfo, i18n.t)).toBe("Yetkisiz erişim denemesi.");
    });

    it("does not misclassify password length or complexity errors as passwordRequired", async () => {
      // Register şemasında 8 karakterden kısa şifre girildiğinde
      const parsed = registerSchema.safeParse({
        role: "requester",
        name: "Ahmet Yılmaz",
        email: "ahmet@example.com",
        password: "123", // Çok kısa
      });

      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        const passwordIssue = parsed.error.issues.find((i) => i.path[0] === "password");
        expect(passwordIssue).toBeDefined();

        const info = getZodErrorInfo(passwordIssue, "Bilgileri kontrol edin.");
        // passwordRequired olarak YANLIŞ sınıflandırılmamalı
        expect(info.key).not.toBe("passwordRequired");
        // Orijinal anlamlı Zod mesajı korunmalı
        expect(info.fallback).toBe("Şifre en az 8 karakter olmalı.");

        await i18n.changeLanguage("tr");
        expect(resolveTranslatableError(info, i18n.t)).toBe("Şifre en az 8 karakter olmalı.");

        // Çevirisi olmayan Zod kuralı için dil değiştiğinde de orijinal mesaj korunur (generic fallback ile ezilmez)
        await i18n.changeLanguage("en");
        expect(resolveTranslatableError(info, i18n.t)).toBe("Şifre en az 8 karakter olmalı.");
      }
    });

    it("preserves meaningful validation messages for other fields (e.g. name, hospitalName) without matching translation", async () => {
      const parsed = registerSchema.safeParse({
        role: "requester",
        name: "A", // Çok kısa
        email: "ahmet@example.com",
        password: "password123",
      });

      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        const nameIssue = parsed.error.issues.find((i) => i.path[0] === "name");
        expect(nameIssue).toBeDefined();

        const info = getZodErrorInfo(nameIssue, "Bilgileri kontrol edin.");
        expect(info.fallback).toBe("Ad en az 2 karakter olmalı.");

        // Jenerik fallback ile ezilmemeli
        await i18n.changeLanguage("tr");
        expect(resolveTranslatableError(info, i18n.t)).toBe("Ad en az 2 karakter olmalı.");

        await i18n.changeLanguage("en");
        expect(resolveTranslatableError(info, i18n.t)).toBe("Ad en az 2 karakter olmalı.");
      }

      // Başka bir form şeması örneği: createRequestSchema
      const reqParsed = createRequestSchema.safeParse({
        patientBloodType: "A_POS",
        unitsNeeded: 0, // En az 1 olmalı
        hospitalName: "H", // En az 2 karakter
        latitude: 41,
        longitude: 29,
        urgency: "urgent",
      });
      expect(reqParsed.success).toBe(false);
      if (!reqParsed.success) {
        const unitsIssue = reqParsed.error.issues.find((i) => i.path[0] === "unitsNeeded");
        const unitsInfo = getZodErrorInfo(unitsIssue, "Bilgileri kontrol edin.");
        expect(resolveTranslatableError(unitsInfo, i18n.t)).toBe("En az 1 ünite olmalı.");
      }
    });

    it("uses translatable fallback only when issue is missing/undefined", async () => {
      const info = getZodErrorInfo(undefined, "Bilgileri kontrol edin.");
      expect(info.key).toBe("fallback");

      await i18n.changeLanguage("tr");
      expect(resolveTranslatableError(info, i18n.t)).toBe("Bilgileri kontrol edin.");

      await i18n.changeLanguage("en");
      expect(resolveTranslatableError(info, i18n.t)).toBe("Please check your information.");
    });
  });

  it("preserves backward compatibility of getApiErrorMessage", () => {
    const errorWithMsg = createMockAxiosError(400, {
      error: { code: "SOME_CODE", message: "Orijinal hata iletisi" },
    });
    expect(getApiErrorMessage(errorWithMsg)).toBe("Orijinal hata iletisi");

    const timeout = createMockAxiosError(undefined, undefined, "ECONNABORTED");
    expect(getApiErrorMessage(timeout)).toBe("Sunucu yanıt vermedi. Lütfen tekrar deneyin.");

    const generic = new Error("Something else");
    expect(getApiErrorMessage(generic)).toBe("Bir hata oluştu. Lütfen tekrar deneyin.");
  });
});
