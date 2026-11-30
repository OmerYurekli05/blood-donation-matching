import axios from "axios";
import type { TFunction } from "i18next";
import type { ZodIssue } from "zod";

export interface TranslatableError {
  type: "api" | "client" | "validation";
  key: string;
  fallback: string;
}

export function resolveTranslatableError(
  err: TranslatableError | null | undefined,
  t: TFunction,
): string {
  if (!err) return "";
  if (err.type === "api" && err.key) {
    return t(`errors.${err.key}`, { defaultValue: err.fallback });
  }
  if (err.type === "client" && err.key) {
    return t(`errors.client.${err.key}`, { defaultValue: err.fallback });
  }
  if (err.type === "validation" && err.key) {
    return t(`errors.validation.${err.key}`, { defaultValue: err.fallback });
  }
  return err.fallback;
}

export function getApiErrorInfo(error: unknown): TranslatableError {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    const backendCode = data?.error?.code;
    const backendMessage =
      (typeof data?.error?.message === "string" && data.error.message.trim().length > 0
        ? data.error.message
        : undefined) ||
      (typeof data?.message === "string" && data.message.trim().length > 0
        ? data.message
        : undefined) ||
      (typeof data === "string" && data.trim().length > 0 ? data : undefined);

    if (typeof backendCode === "string" && backendCode.length > 0) {
      return {
        type: "api",
        key: backendCode,
        fallback: backendMessage || backendCode,
      };
    }

    if (backendMessage) {
      return {
        type: "api",
        key: "",
        fallback: backendMessage,
      };
    }

    if (error.code === "ECONNABORTED") {
      return {
        type: "client",
        key: "timeout",
        fallback: "Sunucu yanıt vermedi. Lütfen tekrar deneyin.",
      };
    }

    if (!error.response) {
      return {
        type: "client",
        key: "network",
        fallback: "Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.",
      };
    }
  }

  return {
    type: "client",
    key: "unknown",
    fallback: "Bir hata oluştu. Lütfen tekrar deneyin.",
  };
}

export function getZodErrorInfo(
  issue: ZodIssue | undefined,
  fallbackDefault: string,
): TranslatableError {
  if (!issue) {
    return {
      type: "validation",
      key: "fallback",
      fallback: fallbackDefault,
    };
  }

  const field = issue.path[0];
  const code = issue.code;

  if (field === "email") {
    if (code === "invalid_type" || issue.message === "E-posta gerekli.") {
      return { type: "validation", key: "emailRequired", fallback: issue.message };
    }
    if (code === "invalid_format" || issue.message === "Geçerli bir e-posta adresi girin.") {
      return { type: "validation", key: "emailInvalid", fallback: issue.message };
    }
  }

  if (field === "password") {
    // Only classify as passwordRequired if the error is actually that password is missing/required
    if (
      issue.message === "Şifre gerekli." ||
      code === "invalid_type" ||
      (code === "too_small" && (issue as { minimum?: number }).minimum === 1)
    ) {
      return { type: "validation", key: "passwordRequired", fallback: issue.message };
    }
  }

  // Preserve meaningful validation messages from Zod when no matching translation key exists
  if (typeof issue.message === "string" && issue.message.trim().length > 0) {
    return {
      type: "validation",
      key: "",
      fallback: issue.message,
    };
  }

  return {
    type: "validation",
    key: "fallback",
    fallback: fallbackDefault,
  };
}

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    const message =
      (typeof data?.error?.message === "string" && data.error.message.trim().length > 0
        ? data.error.message
        : undefined) ||
      (typeof data?.message === "string" && data.message.trim().length > 0
        ? data.message
        : undefined);

    if (message) {
      return message;
    }

    if (error.code === "ECONNABORTED") {
      return "Sunucu yanıt vermedi. Lütfen tekrar deneyin.";
    }

    if (!error.response) {
      return "Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.";
    }
  }

  return "Bir hata oluştu. Lütfen tekrar deneyin.";
}
