import { describe, expect, it, vi } from "vitest";
import express from "express";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { Request, Response } from "express";
import type { ApiError } from "@bdm/shared";
import { errorHandler } from "../src/middleware/error-handler.ts";
import { createRateLimiter } from "../src/middleware/rate-limit.ts";
import { HttpError } from "../src/utils/http-error.ts";

function fakeReq(ip: string): Request {
  return { ip, socket: { remoteAddress: ip } } as unknown as Request;
}

const fakeRes = {} as Response;

describe("İstek sınırı middleware'i (B16: createRateLimiter)", () => {
  it("limit içindeki isteklere izin verir, limit aşılınca 429 RATE_LIMITED fırlatır", () => {
    let currentTime = 1_000_000;
    const limiter = createRateLimiter({
      windowMs: 60_000,
      max: 3,
      skipInTest: false,
      now: () => currentTime,
    });

    const next = vi.fn();
    limiter(fakeReq("10.0.0.1"), fakeRes, next);
    limiter(fakeReq("10.0.0.1"), fakeRes, next);
    limiter(fakeReq("10.0.0.1"), fakeRes, next);
    expect(next).toHaveBeenCalledTimes(3);

    let thrown: unknown;
    try {
      limiter(fakeReq("10.0.0.1"), fakeRes, next);
    } catch (err) {
      thrown = err;
    }
    expect(thrown).toBeInstanceOf(HttpError);
    expect(thrown).toMatchObject({
      status: 429,
      code: "RATE_LIMITED",
    });

    // Farklı IP etkilenmez
    limiter(fakeReq("10.0.0.2"), fakeRes, next);
    expect(next).toHaveBeenCalledTimes(4);

    // Pencere süresi dolunca eski kayıtlar temizlenir ve tekrar izin verilir
    currentTime += 60_001;
    limiter(fakeReq("10.0.0.1"), fakeRes, next);
    expect(next).toHaveBeenCalledTimes(5);
    expect(limiter.size()).toBe(1);
  });

  it("reset() çağrıldığında sayaçları sıfırlar", () => {
    const limiter = createRateLimiter({ windowMs: 60_000, max: 1, skipInTest: false });
    const next = vi.fn();

    limiter(fakeReq("10.0.0.5"), fakeRes, next);
    expect(() => limiter(fakeReq("10.0.0.5"), fakeRes, next)).toThrow(HttpError);

    limiter.reset();
    expect(limiter.size()).toBe(0);

    limiter(fakeReq("10.0.0.5"), fakeRes, next);
    expect(next).toHaveBeenCalledTimes(2);
  });

  it("skipInTest varsayılan olarak true iken NODE_ENV === 'test' ortamında sınırı atlar", () => {
    expect(process.env.NODE_ENV).toBe("test");
    const limiter = createRateLimiter({ windowMs: 60_000, max: 1 });
    const next = vi.fn();

    limiter(fakeReq("10.0.0.9"), fakeRes, next);
    limiter(fakeReq("10.0.0.9"), fakeRes, next);
    limiter(fakeReq("10.0.0.9"), fakeRes, next);
    expect(next).toHaveBeenCalledTimes(3);
  });

  it("Express hata yakalayıcısıyla ortak 429 { error: { code, message } } biçimi döner", async () => {
    const app = express();
    const limiter = createRateLimiter({ windowMs: 60_000, max: 2, skipInTest: false });
    app.post("/test-limit", limiter, (_req, res) => {
      res.json({ ok: true });
    });
    app.use(errorHandler);

    const server: Server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    const url = `http://localhost:${(server.address() as AddressInfo).port}/test-limit`;

    try {
      expect((await fetch(url, { method: "POST" })).status).toBe(200);
      expect((await fetch(url, { method: "POST" })).status).toBe(200);

      const blocked = await fetch(url, { method: "POST" });
      expect(blocked.status).toBe(429);
      const body = (await blocked.json()) as ApiError;
      expect(body).toEqual({
        error: {
          code: "RATE_LIMITED",
          message: "Çok fazla istek gönderdiniz. Lütfen daha sonra tekrar deneyin.",
        },
      });
    } finally {
      server.close();
    }
  });
});
