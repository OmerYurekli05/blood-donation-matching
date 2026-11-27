import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { ApiError, HealthResponse } from "@bdm/shared";
import { createApp } from "../src/app.ts";

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  server = createApp({ corsOrigin: "http://localhost:5173" }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}/api`;
});

afterAll(() => {
  server.close();
});

describe("API iskeleti", () => {
  it("GET /api/health sunucunun ayakta olduğunu söyler", async () => {
    const res = await fetch(`${baseUrl}/health`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as HealthResponse;
    expect(body.status).toBe("ok");
    expect(new Date(body.time).toString()).not.toBe("Invalid Date");
  });

  it("olmayan adres ortak hata biçiminde 404 döner", async () => {
    const res = await fetch(`${baseUrl}/olmayan-adres`);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "NOT_FOUND", message: "İstenen adres bulunamadı." },
    });
  });

  it("bozuk JSON gövdesi 400 VALIDATION_ERROR döner", async () => {
    const res = await fetch(`${baseUrl}/health`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{bozuk",
    });
    expect(res.status).toBe(400);
    expect(((await res.json()) as ApiError).error.code).toBe("VALIDATION_ERROR");
  });
});

describe("Vekil sunucu ayarı (X3)", () => {
  it("varsayılan olarak X-Forwarded-For başlığına güvenmez", () => {
    const app = createApp({ corsOrigin: "http://localhost:5173" });
    expect(app.get("trust proxy")).toBe(false);
  });

  it("trustProxy: true verilince istemci IP'sini X-Forwarded-For'dan okur", () => {
    const app = createApp({ corsOrigin: "http://localhost:5173", trustProxy: true });
    expect(app.get("trust proxy")).toBe(true);
  });
});
