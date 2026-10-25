import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { ApiError, BloodRequestResponse, BloodType, MatchesResponse } from "@bdm/shared";
import { createApp } from "../src/app.ts";
import { prisma } from "../src/lib/prisma.ts";
import { DEMO_REQUESTER_EMAIL } from "../src/config/demo.ts";
import { sendEmergencyRequestEmail } from "../src/services/email.ts";

vi.mock("../src/services/email.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/services/email.ts")>();
  return {
    ...actual,
    getTransporter: vi.fn(async () => ({})),
    sendEmergencyRequestEmail: vi.fn(),
  };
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
// K sınırını test etmek için diğer noktalardan 100+ km uzakta ayrı test noktası
const FAR_SPOT = { latitude: 39.6, longitude: 42.9 };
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
  baseSpot = MATCH_SPOT,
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
          latitude: baseSpot.latitude + kmNorth * KM_LAT,
          longitude: baseSpot.longitude,
          isAvailable,
        },
      },
    },
  });
  return user.id;
}

beforeEach(() => {
  vi.mocked(sendEmergencyRequestEmail).mockReset();
  vi.mocked(sendEmergencyRequestEmail).mockImplementation(async (payload) => ({
    messageId: "test",
    previewUrl: false,
    accepted: [payload.to],
    rejected: [],
  }));
});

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
      notifiedAt: expect.any(String),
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

describe("Otomatik Bildirim (N3): Eşleşen bağışçılara e-posta bildirimi", () => {
  const matchBody = { ...validBody, ...MATCH_SPOT, unitsNeeded: 1 };

  it("talep oluşunca ilk K eşleşmenin bağışçısına rank sırasıyla e-posta gönderir ve notifications tablosuna sent yazar", async () => {
    const res = await postRequest(matchBody);
    expect(res.status).toBe(201);
    const { request } = (await res.json()) as BloodRequestResponse;

    // 1 ünite -> K = 3. İlk 3 bağışçıya e-posta gitmeli
    expect(sendEmergencyRequestEmail).toHaveBeenCalledTimes(3);

    const calls = vi.mocked(sendEmergencyRequestEmail).mock.calls;
    expect(calls[0][0]).toMatchObject({
      to: TEST_DONOR_EMAIL("oneg-1km"),
      donorName: "B7 oneg-1km",
      patientBloodType: "A_POS",
      unitsNeeded: 1,
      hospitalName: "Balcalı Hastanesi",
      urgency: "critical",
      requestId: request.id,
      distanceKm: 1,
    });
    expect(calls[1][0]).toMatchObject({
      to: TEST_DONOR_EMAIL("apos-3km"),
      donorName: "B7 apos-3km",
      patientBloodType: "A_POS",
      unitsNeeded: 1,
      hospitalName: "Balcalı Hastanesi",
      urgency: "critical",
      requestId: request.id,
      distanceKm: 3,
    });
    expect(calls[2][0]).toMatchObject({
      to: TEST_DONOR_EMAIL("aneg-8km"),
      donorName: "B7 aneg-8km",
      patientBloodType: "A_POS",
      unitsNeeded: 1,
      hospitalName: "Balcalı Hastanesi",
      urgency: "critical",
      requestId: request.id,
      distanceKm: 8,
    });

    const notifications = await prisma.notification.findMany({
      where: { match: { requestId: request.id } },
      include: { match: true },
      orderBy: { match: { rank: "asc" } },
    });
    expect(notifications).toHaveLength(3);
    for (const notif of notifications) {
      expect(notif.status).toBe("sent");
      expect(notif.channel).toBe("email");
      expect(notif.error).toBeNull();
      expect(notif.match?.notifiedAt).not.toBeNull();
    }
  });

  it("K'dan fazla eşleşme varsa yalnızca ilk K kişiye e-posta gönderir, kalan eşleşmede notifiedAt boş kalır", async () => {
    // FAR_SPOT çevresine 5 km içinde 4 uyumlu bağışçı
    await createTestDonor("far-05km", "A_POS", 0.5, true, FAR_SPOT);
    await createTestDonor("far-15km", "A_POS", 1.5, true, FAR_SPOT);
    await createTestDonor("far-25km", "A_POS", 2.5, true, FAR_SPOT);
    await createTestDonor("far-35km", "A_POS", 3.5, true, FAR_SPOT);

    const farBody = { ...validBody, ...FAR_SPOT, unitsNeeded: 1 };
    const res = await postRequest(farBody);
    expect(res.status).toBe(201);
    const { request } = (await res.json()) as BloodRequestResponse;

    // 5 km'de 4 uyumlu bağışçı var (>= K=3). Yarıçap 5 km'de kalır, matchCount 4 olur
    expect(request.searchRadiusKm).toBe(5);
    expect(request.matchCount).toBe(4);

    // Yalnızca ilk K = 3 kişiye e-posta gönderilmiş olmalı
    expect(sendEmergencyRequestEmail).toHaveBeenCalledTimes(3);
    const sentEmails = vi.mocked(sendEmergencyRequestEmail).mock.calls.map((c) => c[0].to);
    expect(sentEmails).toEqual([
      TEST_DONOR_EMAIL("far-05km"),
      TEST_DONOR_EMAIL("far-15km"),
      TEST_DONOR_EMAIL("far-25km"),
    ]);
    expect(sentEmails).not.toContain(TEST_DONOR_EMAIL("far-35km"));

    // Matches tablosunu kontrol et:
    const matches = await prisma.match.findMany({
      where: { requestId: request.id },
      orderBy: { rank: "asc" },
      include: { notifications: true },
    });
    expect(matches).toHaveLength(4);

    // İlk 3'ünde notifiedAt dolu ve notification kaydı sent
    for (let i = 0; i < 3; i++) {
      expect(matches[i].notifiedAt).not.toBeNull();
      expect(matches[i].notifications).toHaveLength(1);
      expect(matches[i].notifications[0].status).toBe("sent");
    }

    // 4. eşleşmede notifiedAt boş ve notification kaydı yok
    expect(matches[3].notifiedAt).toBeNull();
    expect(matches[3].notifications).toHaveLength(0);
  });

  it("gönderimlerden biri hata verirse talep 201 döner, o bağışçı için notifications failed yazılır ve diğerleri sent olur", async () => {
    // 2. gönderim (apos-3km) hata alsın
    vi.mocked(sendEmergencyRequestEmail)
      .mockResolvedValueOnce({
        messageId: "test-1",
        previewUrl: false,
        accepted: [TEST_DONOR_EMAIL("oneg-1km")],
        rejected: [],
      })
      .mockRejectedValueOnce(new Error("SMTP bağlantı hatası"))
      .mockResolvedValueOnce({
        messageId: "test-3",
        previewUrl: false,
        accepted: [TEST_DONOR_EMAIL("aneg-8km")],
        rejected: [],
      });

    const res = await postRequest(matchBody);
    expect(res.status).toBe(201);
    const { request } = (await res.json()) as BloodRequestResponse;

    const matches = await prisma.match.findMany({
      where: { requestId: request.id },
      orderBy: { rank: "asc" },
      include: { notifications: true },
    });
    expect(matches).toHaveLength(3);

    // Rank 1: başarılı
    expect(matches[0].notifiedAt).not.toBeNull();
    expect(matches[0].notifications[0].status).toBe("sent");
    expect(matches[0].notifications[0].error).toBeNull();

    // Rank 2: hata aldı
    expect(matches[1].notifiedAt).toBeNull();
    expect(matches[1].notifications[0].status).toBe("failed");
    expect(matches[1].notifications[0].error).toContain("SMTP bağlantı hatası");

    // Rank 3: başarılı
    expect(matches[2].notifiedAt).not.toBeNull();
    expect(matches[2].notifications[0].status).toBe("sent");
    expect(matches[2].notifications[0].error).toBeNull();
  });
});
