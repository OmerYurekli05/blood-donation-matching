import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type {
  ApiError,
  BloodRequestListResponse,
  BloodRequestResponse,
  BloodType,
  MatchResponse,
  MatchesResponse,
} from "@bdm/shared";
import { createApp } from "../src/app.ts";
import { prisma } from "../src/lib/prisma.ts";
import { DEMO_REQUESTER_EMAIL } from "../src/config/demo.ts";
import { sendEmergencyRequestEmail } from "../src/services/email.ts";
import { getRoadDistances, getRoute } from "../src/services/matching/osrm.ts";
import jwt from "jsonwebtoken";
import { env } from "../src/config/env.ts";
import { signToken } from "../src/utils/jwt.ts";

vi.mock("../src/services/email.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/services/email.ts")>();
  return {
    ...actual,
    getTransporter: vi.fn(async () => ({
      sendMail: vi.fn(async () => ({ messageId: "test", accepted: [], rejected: [] })),
    })),
    sendEmergencyRequestEmail: vi.fn(),
  };
});

vi.mock("../src/services/matching/osrm.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/services/matching/osrm.ts")>()),
  getRoadDistances: vi.fn(),
  getRoute: vi.fn(),
}));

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
let requesterToken: string;
const createdIds: string[] = [];

async function createTestDonor(
  key: string,
  bloodType: BloodType,
  kmNorth: number,
  isAvailable = true,
  baseSpot = MATCH_SPOT,
  phone?: string,
) {
  const user = await prisma.user.create({
    data: {
      name: `B7 ${key}`,
      email: TEST_DONOR_EMAIL(key),
      phone: phone ?? "05551234567",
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

  vi.mocked(getRoadDistances).mockReset();
  vi.mocked(getRoadDistances).mockImplementation(async (_origin, destinations) =>
    destinations.map(() => null),
  );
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
  requesterToken = signToken({ id: demo.id, role: "requester" });
  // Önceki test/demo koşularından kalan demo taleplerini temizle (saatlik 5 talep sınırını etkilemesin)
  await prisma.bloodRequest.deleteMany({ where: { requesterId: demoRequesterId } });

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

// B4: talep uçları requester token'ı ister. Testler demo talep eden hesabının token'ını kullanır.
const authHeader = (token = requesterToken) => ({ authorization: `Bearer ${token}` });

function getAuthed(url: string, token?: string) {
  return fetch(url, { headers: authHeader(token) });
}

async function postRequest(body: unknown, headers: Record<string, string> = authHeader()) {
  const res = await fetch(`${baseUrl}/requests`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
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

  it("talebi oturumdaki talep edenin hesabına kaydeder (B10)", async () => {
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
  beforeAll(async () => {
    await prisma.bloodRequest.deleteMany({ where: { requesterId: demoRequesterId } });
  });

  it("oluşturulan talebi POST yanıtıyla aynı biçimde döner", async () => {
    const created = (await (await postRequest(validBody)).json()) as BloodRequestResponse;

    const res = await getAuthed(`${baseUrl}/requests/${created.request.id}`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(created);
  });

  it("olmayan talep için 404 NOT_FOUND döner", async () => {
    const res = await getAuthed(`${baseUrl}/requests/olmayan-talep-id`);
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
    await prisma.bloodRequest.deleteMany({ where: { requesterId: demoRequesterId } });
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
    const res = await getAuthed(`${baseUrl}/requests/${id}/matches`);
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

  it("eşleşmeleri puana göre sıralı ve sözleşmedeki biçimde döner", async () => {
    const { request } = (await (await postRequest(matchBody)).json()) as BloodRequestResponse;
    const { res, body } = await getMatches(request.id);

    expect(res.status).toBe(200);
    expect(body.requestId).toBe(request.id);
    expect(body.searchRadiusKm).toBe(10);
    expect(body.matches.map((m) => m.donor.id)).toEqual([ids.aPos3, ids.oNeg1, ids.aNeg8]);
    expect(body.matches.map((m) => m.rank)).toEqual([1, 2, 3]);

    const [first] = body.matches;
    expect(first).toEqual({
      id: expect.any(String),
      rank: 1,
      status: "notified",
      notifiedAt: expect.any(String),
      distanceKm: 3,
      roadDistanceKm: null,
      roadDurationMin: null,
      distanceSource: "haversine",
      score: expect.any(Number),
      donor: {
        id: ids.aPos3,
        name: "B7 apos-3km",
        bloodType: "A_POS",
        latitude: expect.any(Number),
        longitude: MATCH_SPOT.longitude,
        phone: null,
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
    expect(donorIds).toEqual([ids.aPos3, ids.oNeg1, ids.aNeg8, ids.oPos30]);
    expect(donorIds).not.toContain(ids.bPos2);
    expect(donorIds).not.toContain(ids.aNeg4);
    expect(donorIds).not.toContain(ids.aPos60);
  });

  it("bağışçının e-postasını döndürmez, kabul etmemiş bağışçıda telefon null döner; kabulde açılır (B12)", async () => {
    const { request } = (await (await postRequest(matchBody)).json()) as BloodRequestResponse;
    const { body } = await getMatches(request.id);
    expect(body.matches.length).toBeGreaterThan(0);

    for (const m of body.matches) {
      expect(Object.keys(m.donor).sort()).toEqual([
        "bloodType",
        "id",
        "latitude",
        "longitude",
        "name",
        "phone",
      ]);
      expect(m.donor.phone).toBeNull();
      expect(m.donor).not.toHaveProperty("email");
    }

    const firstMatch = body.matches[0];
    await prisma.match.update({
      where: { id: firstMatch.id },
      data: { status: "accepted" },
    });

    const { body: updatedBody } = await getMatches(request.id);
    const acceptedMatch = updatedBody.matches.find((m) => m.id === firstMatch.id)!;
    expect(acceptedMatch.status).toBe("accepted");
    expect(acceptedMatch.donor.phone).toBe("05551234567");
    expect(acceptedMatch.donor).not.toHaveProperty("email");

    const otherMatch = updatedBody.matches.find((m) => m.id !== firstMatch.id);
    if (otherMatch) {
      expect(otherMatch.donor.phone).toBeNull();
    }
  });

  it("eşleşme yoksa boş liste döner", async () => {
    const { request } = (await (await postRequest(validBody)).json()) as BloodRequestResponse;
    const { res, body } = await getMatches(request.id);
    expect(res.status).toBe(200);
    expect(body).toEqual({ requestId: request.id, searchRadiusKm: 50, matches: [] });
  });

  it("H5: rotayı yalnızca talep sahibine ve kabul edilmiş eşleşme için döner", async ({
    onTestFinished,
  }) => {
    const owner = await prisma.user.create({
      data: {
        name: "H5",
        email: "h5-owner@requests.test",
        passwordHash: "test",
        role: "requester",
      },
    });
    onTestFinished(async () => {
      await prisma.user.delete({ where: { id: owner.id } });
    });
    const ownerToken = signToken(owner);
    const created = await postRequest(matchBody, authHeader(ownerToken));
    expect(created.status).toBe(201);
    const { request } = (await created.json()) as BloodRequestResponse;
    const matches = await getAuthed(`${baseUrl}/requests/${request.id}/matches`, ownerToken);
    const {
      matches: [match, fallbackMatch],
    } = (await matches.json()) as MatchesResponse;
    const routeUrl = `${baseUrl}/requests/${request.id}/matches/${match.id}/route`;
    const outsider = signToken({ id: "h5-other-requester", role: "requester" });
    const route = {
      coordinates: [
        [38.627, 42.9],
        [38.6, 42.9],
      ] as [number, number][],
      distanceKm: 3.4,
      durationMin: 5,
    };
    vi.mocked(getRoute).mockReset().mockResolvedValueOnce(route).mockResolvedValueOnce(null);

    expect((await getAuthed(routeUrl, ownerToken)).status).toBe(404);
    expect(getRoute).not.toHaveBeenCalled();

    await prisma.match.update({ where: { id: match.id }, data: { status: "accepted" } });
    expect((await getAuthed(routeUrl, outsider)).status).toBe(404);
    expect(
      (await getAuthed(routeUrl.replace(request.id, "different-request"), ownerToken)).status,
    ).toBe(404);
    expect(getRoute).not.toHaveBeenCalled();

    const responses = await Promise.all([
      getAuthed(routeUrl, ownerToken),
      getAuthed(routeUrl, ownerToken),
    ]);
    for (const response of responses) {
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ route });
    }
    expect(getRoute).toHaveBeenCalledTimes(1);
    expect((await getAuthed(routeUrl, outsider)).status).toBe(404);

    await prisma.match.update({ where: { id: fallbackMatch.id }, data: { status: "donated" } });
    const unavailable = await getAuthed(
      `${baseUrl}/requests/${request.id}/matches/${fallbackMatch.id}/route`,
      ownerToken,
    );
    expect(unavailable.status).toBe(200);
    expect(await unavailable.json()).toEqual({ route: null });
  });

  it("olmayan talep için 404 NOT_FOUND döner", async () => {
    const res = await getAuthed(`${baseUrl}/requests/olmayan-talep-id/matches`);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "NOT_FOUND", message: "Talep bulunamadı." },
    });
  });
});

describe("Otomatik Bildirim (N3): Eşleşen bağışçılara e-posta bildirimi", () => {
  const matchBody = { ...validBody, ...MATCH_SPOT, unitsNeeded: 1 };

  beforeAll(async () => {
    await prisma.bloodRequest.deleteMany({ where: { requesterId: demoRequesterId } });
  });

  it("talep oluşunca ilk K eşleşmenin bağışçısına rank sırasıyla e-posta gönderir ve notifications tablosuna sent yazar", async () => {
    const res = await postRequest(matchBody);
    expect(res.status).toBe(201);
    const { request } = (await res.json()) as BloodRequestResponse;

    // 1 ünite -> K = 3. İlk 3 bağışçıya e-posta gitmeli
    expect(sendEmergencyRequestEmail).toHaveBeenCalledTimes(3);

    const calls = vi.mocked(sendEmergencyRequestEmail).mock.calls;
    expect(calls[0][0]).toMatchObject({
      to: TEST_DONOR_EMAIL("apos-3km"),
      donorName: "B7 apos-3km",
      patientBloodType: "A_POS",
      unitsNeeded: 1,
      hospitalName: "Balcalı Hastanesi",
      urgency: "critical",
      requestId: request.id,
      distanceKm: 3,
    });
    expect(calls[1][0]).toMatchObject({
      to: TEST_DONOR_EMAIL("oneg-1km"),
      donorName: "B7 oneg-1km",
      patientBloodType: "A_POS",
      unitsNeeded: 1,
      hospitalName: "Balcalı Hastanesi",
      urgency: "critical",
      requestId: request.id,
      distanceKm: 1,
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
    expect(notifications.map((notification) => notification.match?.score)).toEqual([
      0.745, 0.615, 0.195,
    ]);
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

    // B15: 1 ünitede ilk 3 kişi notified, kalan pending; API yanıtında da aynı görünür.
    expect(matches.map((m) => m.status)).toEqual(["notified", "notified", "notified", "pending"]);
    const apiRes = await getAuthed(`${baseUrl}/requests/${request.id}/matches`);
    const { matches: apiMatches } = (await apiRes.json()) as MatchesResponse;
    expect(apiMatches.map((m) => [m.status, m.notifiedAt === null])).toEqual([
      ["notified", false],
      ["notified", false],
      ["notified", false],
      ["pending", true],
    ]);
  });

  it("gönderimlerden biri hata verirse talep 201 döner, o bağışçı için notifications failed yazılır ve diğerleri sent olur", async () => {
    // 2. gönderim (oneg-1km) hata alsın
    vi.mocked(sendEmergencyRequestEmail)
      .mockResolvedValueOnce({
        messageId: "test-1",
        previewUrl: false,
        accepted: [TEST_DONOR_EMAIL("apos-3km")],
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

    // B15: başarısız gönderimin eşleşmesi pending kalır, diğerleri notified olur.
    expect(matches.map((m) => m.status)).toEqual(["notified", "pending", "notified"]);
    const apiRes = await getAuthed(`${baseUrl}/requests/${request.id}/matches`);
    const { matches: apiMatches } = (await apiRes.json()) as MatchesResponse;
    expect(apiMatches.map((m) => m.status)).toEqual(["notified", "pending", "notified"]);
  });
});

describe("OSRM Yol Mesafesi (M5): POST /api/requests ile yol mesafesi ve puan sırası", () => {
  const matchBody = { ...validBody, ...MATCH_SPOT, unitsNeeded: 1 };

  beforeAll(async () => {
    await prisma.bloodRequest.deleteMany({ where: { requesterId: demoRequesterId } });
  });

  it("sahte OSRM sonuçlarıyla yol mesafesini kaydeder, puanı yol mesafesiyle yeniden hesaplar ve distanceSource 'osrm' olur", async () => {
    // MATCH_SPOT adayları:
    // 1. apos-3km (kuş uçuşu 3 km) -> OSRM yolu: 12.0 km, 15 dk
    // 2. oneg-1km (kuş uçuşu 1 km) -> OSRM yolu: 2.0 km, 3 dk
    // 3. aneg-8km (kuş uçuşu 8 km) -> OSRM yolu: 9.0 km, 10 dk
    vi.mocked(getRoadDistances).mockResolvedValueOnce([
      { distanceKm: 12.0, durationMin: 15 },
      { distanceKm: 2.0, durationMin: 3 },
      { distanceKm: 9.0, durationMin: 10 },
    ]);

    const res = await postRequest(matchBody);
    expect(res.status).toBe(201);
    const { request } = (await res.json()) as BloodRequestResponse;

    // getRoadDistances çağrısını kontrol et: talep konumu ve en fazla 5 hedef gönderilmiş olmalı
    expect(getRoadDistances).toHaveBeenCalledTimes(1);
    const [callOrigin, callDestinations] = vi.mocked(getRoadDistances).mock.calls[0];
    expect(callOrigin).toMatchObject({
      latitude: matchBody.latitude,
      longitude: matchBody.longitude,
    });
    expect(callDestinations.length).toBeLessThanOrEqual(5);

    const matchRes = await getAuthed(`${baseUrl}/requests/${request.id}/matches`);
    expect(matchRes.status).toBe(200);
    const { matches } = (await matchRes.json()) as MatchesResponse;

    expect(matches).toHaveLength(3);

    expect(matches.map((match) => match.score)).toEqual([0.555, 0.325, 0.135]);

    // Rank 1: oneg-1km (yol 2.0 km)
    expect(matches[0].rank).toBe(1);
    expect(matches[0].donor.name).toBe("B7 oneg-1km");
    expect(matches[0].distanceKm).toBe(1);
    expect(matches[0].roadDistanceKm).toBe(2.0);
    expect(matches[0].roadDurationMin).toBe(3);
    expect(matches[0].distanceSource).toBe("osrm");

    // Rank 2: apos-3km (yol 12.0 km)
    expect(matches[1].rank).toBe(2);
    expect(matches[1].donor.name).toBe("B7 apos-3km");
    expect(matches[1].distanceKm).toBe(3);
    expect(matches[1].roadDistanceKm).toBe(12.0);
    expect(matches[1].roadDurationMin).toBe(15);
    expect(matches[1].distanceSource).toBe("osrm");

    // Rank 3: aneg-8km (yol 9.0 km)
    expect(matches[2].rank).toBe(3);
    expect(matches[2].donor.name).toBe("B7 aneg-8km");
    expect(matches[2].distanceKm).toBe(8);
    expect(matches[2].roadDistanceKm).toBe(9.0);
    expect(matches[2].roadDurationMin).toBe(10);
    expect(matches[2].distanceSource).toBe("osrm");
  });

  it("OSRM cevap vermezse (null dönerse) talep 201 ile oluşur, yol alanları null ve distanceSource 'haversine' olur", async () => {
    // getRoadDistances varsayılan olarak her hedef için null döner (beforeEach)
    const res = await postRequest(matchBody);
    expect(res.status).toBe(201);
    const { request } = (await res.json()) as BloodRequestResponse;

    const matchRes = await getAuthed(`${baseUrl}/requests/${request.id}/matches`);
    expect(matchRes.status).toBe(200);
    const { matches } = (await matchRes.json()) as MatchesResponse;

    expect(matches).toHaveLength(3);
    for (const match of matches) {
      expect(match.roadDistanceKm).toBeNull();
      expect(match.roadDurationMin).toBeNull();
      expect(match.distanceSource).toBe("haversine");
    }
    // Orijinal Haversine sırası korunur (1 km, 3 km, 8 km)
    expect(matches[0].donor.name).toBe("B7 apos-3km");
    expect(matches[1].donor.name).toBe("B7 oneg-1km");
    expect(matches[2].donor.name).toBe("B7 aneg-8km");
  });
});

describe("Eşleşme durumu (B15): pending ve notified", () => {
  it("e-posta servisi tamamen çökerse bütün eşleşmeler pending kalır ve talep 201 döner", async () => {
    vi.mocked(sendEmergencyRequestEmail).mockRejectedValue(new Error("SMTP kapalı"));

    const res = await postRequest({ ...validBody, ...MATCH_SPOT, unitsNeeded: 1 });
    expect(res.status).toBe(201);
    const { request } = (await res.json()) as BloodRequestResponse;

    const matchRes = await getAuthed(`${baseUrl}/requests/${request.id}/matches`);
    const { matches } = (await matchRes.json()) as MatchesResponse;
    expect(matches).toHaveLength(3);
    for (const m of matches) {
      expect(m.status).toBe("pending");
      expect(m.notifiedAt).toBeNull();
    }
  });
});

describe("Kimlik doğrulama ve rol kontrolü (B4): talep uçları", () => {
  const unauthorized = {
    error: { code: "UNAUTHORIZED", message: "Oturum açmanız gerekiyor." },
  };
  const forbidden = { error: { code: "FORBIDDEN", message: "Bu işlem için yetkiniz yok." } };
  let donorToken: string;
  let existingId: string;

  beforeAll(async () => {
    await prisma.bloodRequest.deleteMany({ where: { requesterId: demoRequesterId } });
    // Müsait değil: EMPTY_SPOT çevresinde eşleşebilecek bağışçı olmaması gereken diğer testleri bozmaz.
    const donorId = await createTestDonor("auth-donor", "A_POS", 0, false, EMPTY_SPOT);
    donorToken = signToken({ id: donorId, role: "donor" });
    const { request } = (await (await postRequest(validBody)).json()) as BloodRequestResponse;
    existingId = request.id;
  });

  it("token yoksa POST /requests 401 UNAUTHORIZED döner ve talep oluşmaz", async () => {
    const before = await prisma.bloodRequest.count();
    const res = await postRequest(validBody, {});
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual(unauthorized);
    expect(await prisma.bloodRequest.count()).toBe(before);
  });

  it("token yoksa hatalı gövdede de önce 401 döner (doğrulamadan önce koruma)", async () => {
    const res = await postRequest({ unitsNeeded: 0 }, {});
    expect(res.status).toBe(401);
  });

  it("geçersiz, öneksiz ya da başka anahtarla imzalanmış token ile 401 döner", async () => {
    const foreign = jwt.sign({ role: "requester" }, "baska-bir-anahtar", {
      subject: demoRequesterId,
    });
    for (const value of ["Bearer bozuk.token.degeri", requesterToken, `Bearer ${foreign}`]) {
      const res = await postRequest(validBody, { authorization: value });
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual(unauthorized);
    }
  });

  it("süresi dolmuş token ile 401 döner", async () => {
    const expired = jwt.sign(
      { role: "requester", exp: Math.floor(Date.now() / 1000) - 60 },
      env.JWT_SECRET,
      {
        subject: demoRequesterId,
      },
    );
    const res = await postRequest(validBody, authHeader(expired));
    expect(res.status).toBe(401);
  });

  it("bağışçı token'ıyla POST /requests 403 FORBIDDEN döner ve talep oluşmaz", async () => {
    const before = await prisma.bloodRequest.count();
    const res = await postRequest(validBody, authHeader(donorToken));
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual(forbidden);
    expect(await prisma.bloodRequest.count()).toBe(before);
  });

  it("talep eden token'ıyla POST /requests 201 döner", async () => {
    expect((await postRequest(validBody)).status).toBe(201);
  });

  it.each(["", "/matches"])(
    "GET /requests/:id%s token yoksa 401, bağışçıyla 403, talep edenle 200",
    async (suffix) => {
      const url = `${baseUrl}/requests/${existingId}${suffix}`;
      const noToken = await fetch(url);
      expect(noToken.status).toBe(401);
      expect(await noToken.json()).toEqual(unauthorized);

      const asDonor = await getAuthed(url, donorToken);
      expect(asDonor.status).toBe(403);
      expect(await asDonor.json()).toEqual(forbidden);

      expect((await getAuthed(url)).status).toBe(200);
    },
  );
});

describe("Talep sahipliği ve başkasının talebinde 404 (B10)", () => {
  let otherRequesterId: string;
  let otherRequesterToken: string;
  let otherRequestId: string;

  beforeAll(async () => {
    const other = await prisma.user.create({
      data: {
        name: "Başka Talep Eden",
        email: "b10-other-requester@requests.test",
        passwordHash: "test",
        role: "requester",
      },
    });
    otherRequesterId = other.id;
    otherRequesterToken = signToken({ id: other.id, role: "requester" });

    const res = await postRequest(validBody, authHeader(otherRequesterToken));
    const json = (await res.json()) as BloodRequestResponse;
    otherRequestId = json.request.id;
  });

  it("talebi oluşturan kullanıcının ID'si ile kaydeder", async () => {
    const saved = await prisma.bloodRequest.findUniqueOrThrow({ where: { id: otherRequestId } });
    expect(saved.requesterId).toBe(otherRequesterId);
  });

  it("talebin sahibi GET /api/requests/:id ve /matches uçlarından 200 alır", async () => {
    const reqRes = await getAuthed(`${baseUrl}/requests/${otherRequestId}`, otherRequesterToken);
    expect(reqRes.status).toBe(200);

    const matchRes = await getAuthed(
      `${baseUrl}/requests/${otherRequestId}/matches`,
      otherRequesterToken,
    );
    expect(matchRes.status).toBe(200);
  });

  it("başka bir requester'ın talebine erişmeye çalışıldığında 404 NOT_FOUND döner", async () => {
    // demoRequesterId, otherRequestId'nin sahibi değil
    const reqRes = await getAuthed(`${baseUrl}/requests/${otherRequestId}`, requesterToken);
    expect(reqRes.status).toBe(404);
    expect(await reqRes.json()).toEqual({
      error: { code: "NOT_FOUND", message: "Talep bulunamadı." },
    });

    const matchRes = await getAuthed(
      `${baseUrl}/requests/${otherRequestId}/matches`,
      requesterToken,
    );
    expect(matchRes.status).toBe(404);
    expect(await matchRes.json()).toEqual({
      error: { code: "NOT_FOUND", message: "Talep bulunamadı." },
    });
  });
});

describe("İstek sınırı (B16): talep eden başına saatte en fazla 5 talep", () => {
  let limitedRequesterId: string;
  let limitedToken: string;
  let independentToken: string;

  beforeAll(async () => {
    const limited = await prisma.user.create({
      data: {
        name: "Sınırlı Talep Eden",
        email: "b16-limited@requests.test",
        passwordHash: "test",
        role: "requester",
      },
    });
    limitedRequesterId = limited.id;
    limitedToken = signToken({ id: limited.id, role: "requester" });

    const independent = await prisma.user.create({
      data: {
        name: "Bağımsız Talep Eden",
        email: "b16-independent@requests.test",
        passwordHash: "test",
        role: "requester",
      },
    });
    independentToken = signToken({ id: independent.id, role: "requester" });
  });

  it("aynı kullanıcı 1 saatte 6. talebi açmaya çalışınca 429 RATE_LIMITED döner; başka kullanıcı etkilenmez", async () => {
    // 1 saatten eski bir talep sınırı etkilememeli
    const oldReq = await prisma.bloodRequest.create({
      data: {
        requesterId: limitedRequesterId,
        patientBloodType: "A_POS",
        unitsNeeded: 1,
        hospitalName: "Eski Hastane",
        ...EMPTY_SPOT,
        urgency: "normal",
        createdAt: new Date(Date.now() - 61 * 60 * 1000),
        expiresAt: new Date(Date.now() + 47 * 60 * 60 * 1000),
      },
    });
    createdIds.push(oldReq.id);

    for (let i = 0; i < 5; i++) {
      const res = await postRequest(validBody, authHeader(limitedToken));
      expect(res.status, `talep #${i + 1}`).toBe(201);
    }

    const beforeCount = await prisma.bloodRequest.count({
      where: { requesterId: limitedRequesterId },
    });
    const sixth = await postRequest(validBody, authHeader(limitedToken));
    expect(sixth.status).toBe(429);
    expect(await sixth.json()).toEqual({
      error: {
        code: "RATE_LIMITED",
        message: "Çok fazla talep oluşturdunuz. Lütfen daha sonra tekrar deneyin.",
      },
    });
    expect(await prisma.bloodRequest.count({ where: { requesterId: limitedRequesterId } })).toBe(
      beforeCount,
    );

    // Başka kullanıcı etkilenmez ve 201 ile talep oluşturabilir
    const otherRes = await postRequest(validBody, authHeader(independentToken));
    expect(otherRes.status).toBe(201);
  });
});

describe("Taleplerim ve talep durumu yönetimi (B11)", () => {
  let b11RequesterId: string;
  let b11Token: string;
  let otherB11Token: string;
  let b11DonorId: string;
  let b11DonorToken: string;

  beforeAll(async () => {
    const user1 = await prisma.user.create({
      data: {
        name: "B11 Talep Eden 1",
        email: "b11-user1@requests.test",
        passwordHash: "test",
        role: "requester",
      },
    });
    b11RequesterId = user1.id;
    b11Token = signToken({ id: user1.id, role: "requester" });

    const user2 = await prisma.user.create({
      data: {
        name: "B11 Talep Eden 2",
        email: "b11-user2@requests.test",
        passwordHash: "test",
        role: "requester",
      },
    });
    otherB11Token = signToken({ id: user2.id, role: "requester" });

    b11DonorId = await createTestDonor("b11-donor", "A_POS", 0, false, EMPTY_SPOT);
    b11DonorToken = signToken({ id: b11DonorId, role: "donor" });
  });

  it("GET /api/requests yalnızca oturumdaki talep edenin taleplerini createdAt azalan sırada döner", async () => {
    const req1 = await prisma.bloodRequest.create({
      data: {
        requesterId: b11RequesterId,
        patientBloodType: "A_POS",
        unitsNeeded: 1,
        hospitalName: "İlk Talep",
        ...EMPTY_SPOT,
        urgency: "normal",
        createdAt: new Date(Date.now() - 10000),
        expiresAt: new Date(Date.now() + 48 * 3600 * 1000),
      },
    });
    createdIds.push(req1.id);

    const req2 = await prisma.bloodRequest.create({
      data: {
        requesterId: b11RequesterId,
        patientBloodType: "O_NEG",
        unitsNeeded: 2,
        hospitalName: "İkinci Talep",
        ...EMPTY_SPOT,
        urgency: "critical",
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 48 * 3600 * 1000),
      },
    });
    createdIds.push(req2.id);

    const res = await getAuthed(`${baseUrl}/requests`, b11Token);
    expect(res.status).toBe(200);
    const body = (await res.json()) as BloodRequestListResponse;

    expect(body.requests.length).toBeGreaterThanOrEqual(2);
    const myIds = body.requests.map((r) => r.id);
    expect(myIds.indexOf(req2.id)).toBeLessThan(myIds.indexOf(req1.id));
  });

  it("GET /api/requests token yoksa 401, bağışçıyla 403 döner", async () => {
    const noAuth = await fetch(`${baseUrl}/requests`);
    expect(noAuth.status).toBe(401);

    const asDonor = await getAuthed(`${baseUrl}/requests`, b11DonorToken);
    expect(asDonor.status).toBe(403);
  });

  it("PATCH /api/requests/:id/status açık talebi fulfilled yapar; pending ve notified eşleşmeleri expired yapar, accepted eşleşmeyi korur", async () => {
    const req = await prisma.bloodRequest.create({
      data: {
        requesterId: b11RequesterId,
        patientBloodType: "A_POS",
        unitsNeeded: 1,
        hospitalName: "Kapatılacak Hastane",
        ...EMPTY_SPOT,
        urgency: "high",
        status: "open",
        expiresAt: new Date(Date.now() + 48 * 3600 * 1000),
      },
    });
    createdIds.push(req.id);

    const donor2Id = await createTestDonor("b11-d2", "A_POS", 1, false, EMPTY_SPOT);
    const donor3Id = await createTestDonor("b11-d3", "A_POS", 2, false, EMPTY_SPOT);

    await prisma.match.createMany({
      data: [
        {
          requestId: req.id,
          donorId: b11DonorId,
          rank: 1,
          distanceKm: 1,
          distanceSource: "haversine",
          status: "pending",
        },
        {
          requestId: req.id,
          donorId: donor2Id,
          rank: 2,
          distanceKm: 2,
          distanceSource: "haversine",
          status: "notified",
        },
        {
          requestId: req.id,
          donorId: donor3Id,
          rank: 3,
          distanceKm: 3,
          distanceSource: "haversine",
          status: "accepted",
        },
      ],
    });

    const res = await fetch(`${baseUrl}/requests/${req.id}/status`, {
      method: "PATCH",
      headers: { "content-type": "application/json", ...authHeader(b11Token) },
      body: JSON.stringify({ status: "fulfilled" }),
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as BloodRequestResponse;
    expect(json.request.status).toBe("fulfilled");

    const matches = await prisma.match.findMany({
      where: { requestId: req.id },
      orderBy: { rank: "asc" },
    });
    expect(matches[0].status).toBe("expired");
    expect(matches[1].status).toBe("expired");
    expect(matches[2].status).toBe("accepted");
  });

  it("zaten kapatılmış bir talebi tekrar kapatmaya çalışınca 409 INVALID_STATUS döner", async () => {
    const req = await prisma.bloodRequest.create({
      data: {
        requesterId: b11RequesterId,
        patientBloodType: "A_POS",
        unitsNeeded: 1,
        hospitalName: "Zaten Kapanan Hastane",
        ...EMPTY_SPOT,
        urgency: "normal",
        status: "cancelled",
        expiresAt: new Date(Date.now() + 48 * 3600 * 1000),
      },
    });
    createdIds.push(req.id);

    const res = await fetch(`${baseUrl}/requests/${req.id}/status`, {
      method: "PATCH",
      headers: { "content-type": "application/json", ...authHeader(b11Token) },
      body: JSON.stringify({ status: "fulfilled" }),
    });
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      error: { code: "INVALID_STATUS", message: "Bu talep zaten kapatılmış." },
    });
  });

  it("başkasının talebini kapatmaya çalışınca 404 NOT_FOUND döner", async () => {
    const req = await prisma.bloodRequest.create({
      data: {
        requesterId: b11RequesterId,
        patientBloodType: "A_POS",
        unitsNeeded: 1,
        hospitalName: "Başkasının Hastanesi",
        ...EMPTY_SPOT,
        urgency: "normal",
        status: "open",
        expiresAt: new Date(Date.now() + 48 * 3600 * 1000),
      },
    });
    createdIds.push(req.id);

    const res = await fetch(`${baseUrl}/requests/${req.id}/status`, {
      method: "PATCH",
      headers: { "content-type": "application/json", ...authHeader(otherB11Token) },
      body: JSON.stringify({ status: "cancelled" }),
    });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "NOT_FOUND", message: "Talep bulunamadı." },
    });
  });
});

describe("Bağış yapıldı işareti (M8): PATCH /api/requests/:id/matches/:matchId", () => {
  const M8_SPOT = { latitude: 40.7, longitude: 43.4 };
  let m8RequesterId: string;
  let m8RequesterToken: string;
  let otherRequesterToken: string;
  let m8DonorToken: string;

  beforeAll(async () => {
    const reqUser = await prisma.user.create({
      data: {
        name: "M8 Talep Eden",
        email: "m8-requester@requests.test",
        passwordHash: "test",
        role: "requester",
      },
    });
    m8RequesterId = reqUser.id;
    m8RequesterToken = signToken({ id: reqUser.id, role: "requester" });

    const otherUser = await prisma.user.create({
      data: {
        name: "M8 Başka Talep Eden",
        email: "m8-other-requester@requests.test",
        passwordHash: "test",
        role: "requester",
      },
    });
    otherRequesterToken = signToken({ id: otherUser.id, role: "requester" });

    const donorUser = await createTestDonor("m8-role-donor", "A_POS", 0, false, EMPTY_SPOT);
    m8DonorToken = signToken({ id: donorUser, role: "donor" });
  });

  function patchMatch(requestId: string, matchId: string, body: unknown, token = m8RequesterToken) {
    return fetch(`${baseUrl}/requests/${requestId}/matches/${matchId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", ...authHeader(token) },
      body: JSON.stringify(body),
    });
  }

  it("accepted eşleşmeyi donated yapar, lastDonationDate'i bugüne çeker ve bağışçı yeni uyumlu talepte çıkmaz", async () => {
    const donorId = await createTestDonor("m8-donated", "O_NEG", 0.5, true, M8_SPOT);
    await prisma.user.update({
      where: { id: donorId },
      data: { phone: "+905557778899" },
    });

    const req = await prisma.bloodRequest.create({
      data: {
        requesterId: m8RequesterId,
        patientBloodType: "A_POS",
        unitsNeeded: 2,
        hospitalName: "M8 Test Hastanesi",
        ...M8_SPOT,
        urgency: "critical",
        status: "open",
        searchRadiusKm: 5,
        expiresAt: new Date(Date.now() + 48 * 3600 * 1000),
      },
    });
    createdIds.push(req.id);

    const respondedAt = new Date("2026-11-30T10:00:00.000Z");
    const match = await prisma.match.create({
      data: {
        requestId: req.id,
        donorId,
        rank: 1,
        distanceKm: 0.5,
        distanceSource: "haversine",
        status: "accepted",
        notifiedAt: new Date("2026-11-30T09:50:00.000Z"),
        respondedAt,
      },
    });

    const res = await patchMatch(req.id, match.id, { status: "donated" });
    expect(res.status).toBe(200);
    const body = (await res.json()) as MatchResponse;
    expect(body.match).toMatchObject({
      id: match.id,
      rank: 1,
      status: "donated",
      donor: {
        id: donorId,
        bloodType: "O_NEG",
        phone: "+905557778899",
      },
    });

    // respondedAt korunur, lastDonationDate bugün (UTC) olur
    const savedMatch = await prisma.match.findUniqueOrThrow({ where: { id: match.id } });
    expect(savedMatch.status).toBe("donated");
    expect(savedMatch.respondedAt?.toISOString()).toBe(respondedAt.toISOString());

    const savedDonor = await prisma.donor.findUniqueOrThrow({ where: { userId: donorId } });
    const todayIso = new Date().toISOString().slice(0, 10);
    expect(savedDonor.lastDonationDate?.toISOString().slice(0, 10)).toBe(todayIso);

    // Henüz 1/2 ünite karşılandığı için talep açık kalır
    const savedReq = await prisma.bloodRequest.findUniqueOrThrow({ where: { id: req.id } });
    expect(savedReq.status).toBe("open");

    // X2 uygunluk kuralı: aynı noktada yeni uyumlu talep açılınca bağışçı çıkmaz
    const nextReqRes = await postRequest(
      { ...validBody, ...M8_SPOT, unitsNeeded: 1 },
      authHeader(otherRequesterToken),
    );
    expect(nextReqRes.status).toBe(201);
    const { request: nextReq } = (await nextReqRes.json()) as BloodRequestResponse;
    const matchesRes = await getAuthed(
      `${baseUrl}/requests/${nextReq.id}/matches`,
      otherRequesterToken,
    );
    const { matches } = (await matchesRes.json()) as MatchesResponse;
    expect(matches.map((m) => m.donor.id)).not.toContain(donorId);
  });

  it("donated sayısı unitsNeeded'a ulaşınca talebi fulfilled ve bekleyen eşleşmeleri expired yapar", async () => {
    const donorAccepted = await createTestDonor("m8-full-acc", "A_POS", 1, false, EMPTY_SPOT);
    const donorNotified = await createTestDonor("m8-full-not", "A_POS", 2, false, EMPTY_SPOT);
    const donorPending = await createTestDonor("m8-full-pen", "A_POS", 3, false, EMPTY_SPOT);

    const req = await prisma.bloodRequest.create({
      data: {
        requesterId: m8RequesterId,
        patientBloodType: "A_POS",
        unitsNeeded: 1,
        hospitalName: "M8 Dolacak Hastane",
        ...EMPTY_SPOT,
        urgency: "high",
        status: "open",
        searchRadiusKm: 10,
        expiresAt: new Date(Date.now() + 48 * 3600 * 1000),
      },
    });
    createdIds.push(req.id);

    const acceptedMatch = await prisma.match.create({
      data: {
        requestId: req.id,
        donorId: donorAccepted,
        rank: 1,
        distanceKm: 1,
        distanceSource: "haversine",
        status: "accepted",
        notifiedAt: new Date(),
        respondedAt: new Date(),
      },
    });
    const notifiedMatch = await prisma.match.create({
      data: {
        requestId: req.id,
        donorId: donorNotified,
        rank: 2,
        distanceKm: 2,
        distanceSource: "haversine",
        status: "notified",
        notifiedAt: new Date(),
      },
    });
    const pendingMatch = await prisma.match.create({
      data: {
        requestId: req.id,
        donorId: donorPending,
        rank: 3,
        distanceKm: 3,
        distanceSource: "haversine",
        status: "pending",
      },
    });

    const notesBefore = await prisma.notification.count({ where: { userId: m8RequesterId } });

    const res = await patchMatch(req.id, acceptedMatch.id, { status: "donated" });
    expect(res.status).toBe(200);

    const updatedReq = await prisma.bloodRequest.findUniqueOrThrow({ where: { id: req.id } });
    expect(updatedReq.status).toBe("fulfilled");

    const remaining = await prisma.match.findMany({
      where: { id: { in: [notifiedMatch.id, pendingMatch.id] } },
    });
    expect(remaining.every((m) => m.status === "expired")).toBe(true);

    // N8: talep karşılanınca talep edene bildirim gider ve kaydedilir
    const notesAfter = await prisma.notification.count({ where: { userId: m8RequesterId } });
    expect(notesAfter).toBe(notesBefore + 1);
  });

  it("notified eşleşmede 409 INVALID_STATUS, başkasının talebinde 404 ve bağışçı rolünde 403 döner", async () => {
    const donorId = await createTestDonor("m8-notified", "A_POS", 1, false, EMPTY_SPOT);
    const req = await prisma.bloodRequest.create({
      data: {
        requesterId: m8RequesterId,
        patientBloodType: "A_POS",
        unitsNeeded: 1,
        hospitalName: "M8 Hata Hastanesi",
        ...EMPTY_SPOT,
        urgency: "normal",
        status: "open",
        searchRadiusKm: 5,
        expiresAt: new Date(Date.now() + 48 * 3600 * 1000),
      },
    });
    createdIds.push(req.id);

    const notifiedMatch = await prisma.match.create({
      data: {
        requestId: req.id,
        donorId,
        rank: 1,
        distanceKm: 1,
        distanceSource: "haversine",
        status: "notified",
        notifiedAt: new Date(),
      },
    });

    const res409 = await patchMatch(req.id, notifiedMatch.id, { status: "donated" });
    expect(res409.status).toBe(409);
    expect(await res409.json()).toEqual({
      error: {
        code: "INVALID_STATUS",
        message: "Yalnızca kabul eden bağışçı için bağış işaretlenebilir.",
      },
    });

    const res404 = await patchMatch(
      req.id,
      notifiedMatch.id,
      { status: "donated" },
      otherRequesterToken,
    );
    expect(res404.status).toBe(404);

    const res403 = await patchMatch(req.id, notifiedMatch.id, { status: "donated" }, m8DonorToken);
    expect(res403.status).toBe(403);

    const res400 = await patchMatch(req.id, notifiedMatch.id, { status: "accepted" });
    expect(res400.status).toBe(400);
  });
});
