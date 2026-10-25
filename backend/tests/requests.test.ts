import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { ApiError, BloodRequestResponse, BloodType, MatchesResponse } from "@bdm/shared";
import { createApp } from "../src/app.ts";
import { prisma } from "../src/lib/prisma.ts";
import { DEMO_REQUESTER_EMAIL } from "../src/config/demo.ts";
import { getRoadDistances } from "../src/services/matching/osrm.ts";

// Testler OSRM'e gerçek istek atmaz. Varsayılan: OSRM cevap vermedi (hepsi null, Haversine).
// Yol mesafeli senaryoda tek seferlik sahte cevap verilir.
vi.mock("../src/services/matching/osrm.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/services/matching/osrm.ts")>();
  return { ...actual, getRoadDistances: vi.fn() };
});
const mockedRoads = vi.mocked(getRoadDistances);
beforeEach(() => {
  mockedRoads.mockReset();
  mockedRoads.mockImplementation(async (_origin, destinations) => destinations.map(() => null));
});

// Bu testler yerel veritabanını kullanır (npm run db:setup). Demo talep eden hesabı
// seed'de oluşturulur; seed çalıştırılmamışsa test aynı hesabı kendisi açar.
// Testin oluşturduğu talepler ve bağışçılar sonunda silinir.
//
// Eşleştirme sonucu seed bağışçılarından (Adana) etkilenmesin diye talepler, en yakın
// gerçek bağışçıdan yüzlerce km uzakta iki test noktasında açılır:
// EMPTY_SPOT çevresinde 50 km içinde bağışçı yok; MATCH_SPOT çevresine test kendi bağışçılarını koyar.
const EMPTY_SPOT = { latitude: 37.5, longitude: 42.9 };
const MATCH_SPOT = { latitude: 38.6, longitude: 42.9 };
// Enlemde 1 km ≈ 0,008993°
const KM_LAT = 1 / 111.195;
const TEST_DONOR_EMAIL = (key: string) => `b7-${key}@requests.test`;

let server: Server;
let baseUrl: string;
let demoRequesterId: string;
const createdIds: string[] = [];

async function createTestDonor(
  key: string,
  bloodType: BloodType,
  kmNorth: number,
  isAvailable = true,
) {
  const user = await prisma.user.create({
    data: {
      name: `B7 ${key}`,
      email: TEST_DONOR_EMAIL(key),
      passwordHash: "test",
      role: "donor",
      donor: {
        create: {
          bloodType,
          latitude: MATCH_SPOT.latitude + kmNorth * KM_LAT,
          longitude: MATCH_SPOT.longitude,
          isAvailable,
        },
      },
    },
  });
  return user.id;
}

beforeAll(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: "@requests.test" } } });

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
  await prisma.user.deleteMany({ where: { email: { endsWith: "@requests.test" } } });
  await prisma.$disconnect();
  server.close();
});

const validBody = {
  patientBloodType: "A_POS",
  unitsNeeded: 2,
  hospitalName: "Balcalı Hastanesi",
  ...EMPTY_SPOT,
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

    // 50 km içinde bağışçı yok: yarıçap sonuna kadar genişler, eşleşme 0 (hata değil).
    expect(request).toEqual({
      id: expect.any(String),
      ...validBody,
      status: "open",
      searchRadiusKm: 50,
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

describe("Eşleştirme (B7): POST /api/requests ve GET /api/requests/:id/matches", () => {
  // A_POS hasta, 1 ünite → K = 3. MATCH_SPOT'un kuzeyine dizilen bağışçılar:
  const ids: Record<string, string> = {};

  beforeAll(async () => {
    ids.oNeg1 = await createTestDonor("oneg-1km", "O_NEG", 1); // uyumlu
    ids.bPos2 = await createTestDonor("bpos-2km", "B_POS", 2); // A_POS'a uyumsuz
    ids.aPos3 = await createTestDonor("apos-3km", "A_POS", 3); // uyumlu
    ids.aNeg4 = await createTestDonor("aneg-4km", "A_NEG", 4, false); // müsait değil
    ids.aNeg8 = await createTestDonor("aneg-8km", "A_NEG", 8); // uyumlu
    ids.oPos30 = await createTestDonor("opos-30km", "O_POS", 30); // uyumlu, 10 km dışında
    ids.aPos60 = await createTestDonor("apos-60km", "A_POS", 60); // 50 km dışında
  });

  const matchBody = { ...validBody, ...MATCH_SPOT, unitsNeeded: 1 };

  async function getMatches(id: string) {
    const res = await fetch(`${baseUrl}/requests/${id}/matches`);
    return { res, body: (await res.json()) as MatchesResponse };
  }

  it("uyumlu ve müsait bağışçıları bulur; yarıçapı K'ya ulaşana kadar genişletir", async () => {
    const res = await postRequest(matchBody);
    expect(res.status).toBe(201);
    const { request } = (await res.json()) as BloodRequestResponse;

    // 5 km içinde 2 uyumlu bağışçı var (< 3) → 10 km'de 3'e ulaşır.
    expect(request.searchRadiusKm).toBe(10);
    expect(request.matchCount).toBe(3);
  });

  it("eşleşmeleri mesafeye göre sıralı ve sözleşmedeki biçimde döner", async () => {
    const { request } = (await (await postRequest(matchBody)).json()) as BloodRequestResponse;
    const { res, body } = await getMatches(request.id);

    expect(res.status).toBe(200);
    expect(body.requestId).toBe(request.id);
    expect(body.searchRadiusKm).toBe(10);
    expect(body.matches.map((m) => m.donor.id)).toEqual([ids.oNeg1, ids.aPos3, ids.aNeg8]);
    expect(body.matches.map((m) => m.rank)).toEqual([1, 2, 3]);

    const [first] = body.matches;
    expect(first).toEqual({
      id: expect.any(String),
      rank: 1,
      status: "notified",
      notifiedAt: null,
      distanceKm: 1,
      roadDistanceKm: null,
      roadDurationMin: null,
      distanceSource: "haversine",
      donor: {
        id: ids.oNeg1,
        name: "B7 oneg-1km",
        bloodType: "O_NEG",
        latitude: expect.any(Number),
        longitude: MATCH_SPOT.longitude,
      },
    });
    expect(body.matches[2].distanceKm).toBe(8);
  });

  it("uyumsuz, müsait olmayan ve 50 km dışındaki bağışçıları eşleştirmez", async () => {
    // 3 ünite → K = 9: 50 km'ye kadar genişler, uyumlu ve müsait olan 4 kişi bulunur.
    const res = await postRequest({ ...matchBody, unitsNeeded: 3 });
    const { request } = (await res.json()) as BloodRequestResponse;
    expect(request.searchRadiusKm).toBe(50);

    const { body } = await getMatches(request.id);
    const donorIds = body.matches.map((m) => m.donor.id);
    expect(donorIds).toEqual([ids.oNeg1, ids.aPos3, ids.aNeg8, ids.oPos30]);
    expect(donorIds).not.toContain(ids.bPos2);
    expect(donorIds).not.toContain(ids.aNeg4);
    expect(donorIds).not.toContain(ids.aPos60);
  });

  it("en yakın adaylar için OSRM yol mesafesini kaydeder ve sırayı ona göre yeniler", async () => {
    // Haversine sırası oNeg1 (1 km), aPos3 (3 km), aNeg8 (8 km). Yolda 3 km'lik bağışçı
    // nehrin karşısında kalsın: yol 12 km, böylece 8 km'lik bağışçının arkasına düşer.
    mockedRoads.mockResolvedValueOnce([
      { distanceKm: 1.4, durationMin: 3 },
      { distanceKm: 12, durationMin: 18 },
      { distanceKm: 9.1, durationMin: 12 },
    ]);

    const { request } = (await (await postRequest(matchBody)).json()) as BloodRequestResponse;
    const { body } = await getMatches(request.id);

    // En yakın en fazla 5 aday sorulur; istek talep konumundan yapılır.
    const [origin, destinations] = mockedRoads.mock.calls[0];
    expect(origin).toMatchObject(MATCH_SPOT);
    expect(destinations).toHaveLength(3);

    expect(body.matches.map((m) => [m.rank, m.donor.id])).toEqual([
      [1, ids.oNeg1],
      [2, ids.aNeg8],
      [3, ids.aPos3],
    ]);
    expect(body.matches[0]).toMatchObject({
      distanceKm: 1,
      roadDistanceKm: 1.4,
      roadDurationMin: 3,
      distanceSource: "osrm",
    });
  });

  it("OSRM cevap vermezse talep yine oluşur, Haversine kullanılır", async () => {
    const res = await postRequest(matchBody);
    expect(res.status).toBe(201);
    const { request } = (await res.json()) as BloodRequestResponse;

    const { body } = await getMatches(request.id);
    expect(body.matches).toHaveLength(3);
    for (const m of body.matches) {
      expect(m).toMatchObject({
        roadDistanceKm: null,
        roadDurationMin: null,
        distanceSource: "haversine",
      });
    }
  });

  it("bağışçının telefonunu ve e-postasını döndürmez", async () => {
    const { request } = (await (await postRequest(matchBody)).json()) as BloodRequestResponse;
    const { body } = await getMatches(request.id);
    for (const m of body.matches) {
      expect(Object.keys(m.donor).sort()).toEqual([
        "bloodType",
        "id",
        "latitude",
        "longitude",
        "name",
      ]);
    }
  });

  it("eşleşme yoksa boş liste döner", async () => {
    const { request } = (await (await postRequest(validBody)).json()) as BloodRequestResponse;
    const { res, body } = await getMatches(request.id);
    expect(res.status).toBe(200);
    expect(body).toEqual({ requestId: request.id, searchRadiusKm: 50, matches: [] });
  });

  it("olmayan talep için 404 NOT_FOUND döner", async () => {
    const res = await fetch(`${baseUrl}/requests/olmayan-talep-id/matches`);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "NOT_FOUND", message: "Talep bulunamadı." },
    });
  });
});
