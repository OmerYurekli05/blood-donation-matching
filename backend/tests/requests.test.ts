import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { ApiError, BloodRequestResponse } from "@bdm/shared";
import { createApp } from "../src/app.ts";
import { prisma } from "../src/lib/prisma.ts";
import { DEMO_REQUESTER_EMAIL } from "../src/config/demo.ts";

// Bu testler yerel veritabanını kullanır (npm run db:setup). Demo talep eden hesabı
// seed'de oluşturulur; seed çalıştırılmamışsa test aynı hesabı kendisi açar.
// Testin oluşturduğu talepler sonunda silinir.

let server: Server;
let baseUrl: string;
let demoRequesterId: string;
const createdIds: string[] = [];

beforeAll(async () => {
  const demo = await prisma.user.upsert({
    where: { email: DEMO_REQUESTER_EMAIL },
    update: {},
    create: {
      name: "Demo Talep Eden",
      email: DEMO_REQUESTER_EMAIL,
      passwordHash: "test",
      role: "requester",
    },
  });
  demoRequesterId = demo.id;

  server = createApp({ corsOrigin: "http://localhost:5173" }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}/api`;
});

afterAll(async () => {
  await prisma.bloodRequest.deleteMany({ where: { id: { in: createdIds } } });
  await prisma.$disconnect();
  server.close();
});

const validBody = {
  patientBloodType: "A_POS",
  unitsNeeded: 2,
  hospitalName: "Balcalı Hastanesi",
  latitude: 37.0602,
  longitude: 35.3597,
  urgency: "critical",
};

async function postRequest(body: unknown) {
  const res = await fetch(`${baseUrl}/requests`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.status === 201) {
    const json = (await res.clone().json()) as BloodRequestResponse;
    createdIds.push(json.request.id);
  }
  return res;
}

describe("POST /api/requests", () => {
  it("talebi kaydeder, 201 ile sözleşmedeki biçimi döner", async () => {
    const res = await postRequest(validBody);
    expect(res.status).toBe(201);
    const { request } = (await res.json()) as BloodRequestResponse;

    expect(request).toEqual({
      id: expect.any(String),
      ...validBody,
      status: "open",
      searchRadiusKm: 5,
      matchCount: 0,
      createdAt: expect.any(String),
      expiresAt: expect.any(String),
    });
    expect(new Date(request.createdAt).toISOString()).toBe(request.createdAt);
  });

  it("süre sonu oluşturulmadan tam 48 saat sonradır", async () => {
    const { request } = (await (await postRequest(validBody)).json()) as BloodRequestResponse;
    const diffMs = Date.parse(request.expiresAt) - Date.parse(request.createdAt);
    expect(diffMs).toBe(48 * 60 * 60 * 1000);
  });

  it("token istemez ve talebi demo talep eden hesabına yazar", async () => {
    const { request } = (await (await postRequest(validBody)).json()) as BloodRequestResponse;
    const saved = await prisma.bloodRequest.findUniqueOrThrow({ where: { id: request.id } });
    expect(saved.requesterId).toBe(demoRequesterId);
  });

  it("hastane adındaki baştaki ve sondaki boşlukları kırpar", async () => {
    const res = await postRequest({ ...validBody, hospitalName: "  Balcalı Hastanesi  " });
    const { request } = (await res.json()) as BloodRequestResponse;
    expect(request.hospitalName).toBe("Balcalı Hastanesi");
  });

  it("hatalı alanları 400 VALIDATION_ERROR ile bildirir ve kayıt oluşturmaz", async () => {
    const before = await prisma.bloodRequest.count();
    const res = await postRequest({
      ...validBody,
      unitsNeeded: 0,
      patientBloodType: "A+",
      urgency: "acil",
    });
    expect(res.status).toBe(400);
    const { error } = (await res.json()) as ApiError;
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(error.details?.map((d) => d.path).sort()).toEqual([
      "patientBloodType",
      "unitsNeeded",
      "urgency",
    ]);
    expect(error.details?.find((d) => d.path === "unitsNeeded")?.message).toBe(
      "En az 1 ünite olmalı.",
    );
    expect(await prisma.bloodRequest.count()).toBe(before);
  });

  it("sözleşmede olmayan alanları (örn. status) kabul etmez", async () => {
    const res = await postRequest({ ...validBody, status: "fulfilled" });
    expect(res.status).toBe(400);
  });
});

describe("GET /api/requests/:id", () => {
  it("oluşturulan talebi POST yanıtıyla aynı biçimde döner", async () => {
    const created = (await (await postRequest(validBody)).json()) as BloodRequestResponse;

    const res = await fetch(`${baseUrl}/requests/${created.request.id}`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(created);
  });

  it("olmayan talep için 404 NOT_FOUND döner", async () => {
    const res = await fetch(`${baseUrl}/requests/olmayan-talep-id`);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "NOT_FOUND", message: "Talep bulunamadı." },
    });
  });
});
