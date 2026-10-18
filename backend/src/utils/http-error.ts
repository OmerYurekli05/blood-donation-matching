import type { ApiErrorCode, ApiErrorDetail } from "@bdm/shared";

// Route'larda beklenen hataları fırlatmak için: throw new HttpError(404, "NOT_FOUND", "Talep bulunamadı.")
// Hata yakalayıcı bunu docs/API.md'deki biçime çevirir.
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ApiErrorCode,
    message: string,
    public readonly details?: ApiErrorDetail[],
  ) {
    super(message);
    this.name = "HttpError";
  }
}
