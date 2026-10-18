import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import type { ApiError } from "@bdm/shared";
import { HttpError } from "../utils/http-error.ts";

export const notFound: RequestHandler = (_req, res) => {
  const body: ApiError = { error: { code: "NOT_FOUND", message: "İstenen adres bulunamadı." } };
  res.status(404).json(body);
};

// Bütün hataları docs/API.md'deki ortak biçime çevirir: { error: { code, message, details? } }
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    const body: ApiError = {
      error: { code: err.code, message: err.message, details: err.details },
    };
    res.status(err.status).json(body);
    return;
  }

  if (err instanceof ZodError) {
    const body: ApiError = {
      error: {
        code: "VALIDATION_ERROR",
        message: "Gönderilen bilgilerde hata var.",
        details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      },
    };
    res.status(400).json(body);
    return;
  }

  // express.json() bozuk JSON'da bu hatayı verir.
  if (err?.type === "entity.parse.failed") {
    const body: ApiError = {
      error: { code: "VALIDATION_ERROR", message: "İstek gövdesi geçerli bir JSON değil." },
    };
    res.status(400).json(body);
    return;
  }

  console.error(err);
  const body: ApiError = {
    error: {
      code: "INTERNAL_ERROR",
      message: "Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.",
    },
  };
  res.status(500).json(body);
};
