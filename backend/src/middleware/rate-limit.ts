import type { RequestHandler } from "express";
import { HttpError } from "../utils/http-error.ts";

export interface RateLimiterOptions {
  windowMs: number;
  max: number;
  message?: string;
  /** Varsayılan true: NODE_ENV === "test" iken sınırlamayı atlar. */
  skipInTest?: boolean;
  /** Testlerde deterministik zaman akışı için isteğe bağlı saat fonksiyonu. */
  now?: () => number;
}

export interface RateLimiterMiddleware extends RequestHandler {
  reset: () => void;
  size: () => number;
}

interface CounterEntry {
  count: number;
  resetAt: number;
}

const DEFAULT_RATE_LIMIT_MESSAGE = "Çok fazla istek gönderdiniz. Lütfen daha sonra tekrar deneyin.";

/**
 * Yeni npm paketi eklemeden, bellekte IP başına istek sayacı tutan basit Express middleware'i (B16).
 * Süresi dolan kayıtları otomatik temizler; limit aşılınca 429 RATE_LIMITED fırlatır.
 */
export function createRateLimiter(options: RateLimiterOptions): RateLimiterMiddleware {
  const {
    windowMs,
    max,
    message = DEFAULT_RATE_LIMIT_MESSAGE,
    skipInTest = true,
    now = () => Date.now(),
  } = options;

  const store = new Map<string, CounterEntry>();

  function pruneExpired(currentTime: number) {
    for (const [key, entry] of store.entries()) {
      if (currentTime >= entry.resetAt) {
        store.delete(key);
      }
    }
  }

  const handler: RequestHandler = (req, _res, next) => {
    if (skipInTest && process.env.NODE_ENV === "test") {
      next();
      return;
    }

    const currentTime = now();
    pruneExpired(currentTime);

    const ip = req.ip || req.socket?.remoteAddress || "unknown";
    const existing = store.get(ip);

    if (!existing) {
      store.set(ip, { count: 1, resetAt: currentTime + windowMs });
      next();
      return;
    }

    if (existing.count >= max) {
      throw new HttpError(429, "RATE_LIMITED", message);
    }

    existing.count += 1;
    next();
  };

  const middleware = handler as RateLimiterMiddleware;
  middleware.reset = () => {
    store.clear();
  };
  middleware.size = () => store.size;

  return middleware;
}
