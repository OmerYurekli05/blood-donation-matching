import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { ApiError, BloodRequestResponse, DonorMatchesResponse, MeResponse } from "@bdm/shared";
import { createApp } from "../src/app.ts";
import { prisma } from "../src/lib/prisma.ts";
import { sendEmergencyRequestEmail } from "../src/services/email.ts";
import { getRoadDistances } from "../src/services/matching/osrm.ts";
import { waitForPendingNotifications } from "../src/services/rematch.ts";
import { signToken } from "../src/utils/jwt.ts";

vi.mock("../src/services/email.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/services/email.ts")>();
  return {
    ...actual,
    getTransporter: vi.fn(async () => ({})),
    sendEmergencyRequestEmail: vi.fn(),
  };
});

vi.mock("../src/services/matching/osrm.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/services/matching/osrm.ts")>()),
  getRoadDistances: vi.fn(),
}));

// Seed bağışçılarından (Adana) ve diğer test noktalarından yüzlerce km uzakta izole bir test konumu.
const DONOR_SPOT = { latitude: 40.3, longitude: 43.2 };
const EMAIL_SUFFIX = `-${Date.now()}@donors.test`;
const testEmail = (key: string) => `${key}${EMAIL_SUFFIX}`;

const unauthorized = {
  error: { code: "UNAUTHORIZED", message: "Oturum açmanız gerekiyor." },
};
const forbidden = {
  error: { code: "FORBIDDEN", message: "Bu işlem için yetkiniz yok." },
};

let server: Server;
let baseUrl: string;
let donorUserId: string;
let donorToken: string;
let otherDonorUserId: string;
let requesterUserId: string;
let requesterToken: string;
let adminToken: string;
const createdRequestIds: string[] = [];

const authHeader = (token: string) => ({ authorization: `Bearer ${token}` });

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
  const donorUser = await prisma.user.create({
    data: {
      name: "Ayşe Yılmaz",
      email: testEmail("donor"),
      phone: "+905551112233",
      passwordHash: "test",
      role: "donor",
      donor: {
        create: {
          bloodType: "O_NEG",
          latitude: DONOR_SPOT.latitude,
          longitude: DONOR_SPOT.longitude,
          isAvailable: true,
          gender: "female",
          birthDate: new Date("1999-04-12"),
          lastDonationDate: new Date("2026-05-20"),
        },
      },
    },
  });
  donorUserId = donorUser.id;
  donorToken = signToken({ id: donorUser.id, role: "donor" });

  const otherDonor = await prisma.user.create({
    data: {
      name: "Veli Demir",
      email: testEmail("other-donor"),
      passwordHash: "test",
      role: "donor",
      donor: {
        create: {
          bloodType: "A_POS",
          latitude: 41.2,
          longitude: 43.2,
          isAvailable: false,
        },
      },
    },
  });
  otherDonorUserId = otherDonor.id;

  const requesterUser = await prisma.user.create({
    data: {
      name: "Mehmet Talep",
      email: testEmail("requester"),
      phone: "+905550009988",
      passwordHash: "test",
      role: "requester",
    },
  });
  requesterUserId = requesterUser.id;
  requesterToken = signToken({ id: requesterUser.id, role: "requester" });

  const adminUser = await prisma.user.create({
    data: {
      name: "Admin Kullanıcı",
      email: testEmail("admin"),
      passwordHash: "test",
      role: "admin",
    },
  });
  adminToken = signToken({ id: adminUser.id, role: "admin" });

  server = createApp({ corsOrigin: "http://localhost:5173" }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}/api`;
});

afterAll(async () => {
  await waitForPendingNotifications();
  if (createdRequestIds.length > 0) {
    await prisma.bloodRequest.deleteMany({ where: { id: { in: createdRequestIds } } });
  }
  await prisma.user.deleteMany({ where: { email: { endsWith: EMAIL_SUFFIX } } });
  await prisma.$disconnect();
  server.close();
});

describe("Kimlik doğrulama ve rol kontrolü (B5): bağışçı uçları", () => {
  const endpoints: Array<{ method: "GET" | "PUT" | "PATCH"; path: string; body?: unknown }> = [
    { method: "GET", path: "/donors/me" },
    { method: "PUT", path: "/donors/me", body: { name: "Yeni Ad" } },
    { method: "PATCH", path: "/donors/me/availability", body: { isAvailable: false } },
    { method: "GET", path: "/donors/me/matches" },
  ];

  it.each(endpoints)("$method $path token yoksa 401 UNAUTHORIZED döner", async (ep) => {
    const res = await fetch(`${baseUrl}${ep.path}`, {
      method: ep.method,
      headers: ep.body ? { "content-type": "application/json" } : {},
      body: ep.body ? JSON.stringify(ep.body) : undefined,
    });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual(unauthorized);
  });

  it("token yoksa hatalı gövdede de doğrulamadan önce 401 döner", async () => {
    const putRes = await fetch(`${baseUrl}/donors/me`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    expect(putRes.status).toBe(401);

    const patchRes = await fetch(`${baseUrl}/donors/me/availability`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ isAvailable: "evet" }),
    });
    expect(patchRes.status).toBe(401);
  });

  it.each(endpoints)("$method $path requester tokeniyle 403 FORBIDDEN döner", async (ep) => {
    const res = await fetch(`${baseUrl}${ep.path}`, {
      method: ep.method,
      headers: {
        ...authHeader(requesterToken),
        ...(ep.body ? { "content-type": "application/json" } : {}),
      },
      body: ep.body ? JSON.stringify(ep.body) : undefined,
    });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual(forbidden);
  });

  it.each(endpoints)("$method $path admin tokeniyle 403 FORBIDDEN döner", async (ep) => {
    const res = await fetch(`${baseUrl}${ep.path}`, {
      method: ep.method,
      headers: {
        ...authHeader(adminToken),
        ...(ep.body ? { "content-type": "application/json" } : {}),
      },
      body: ep.body ? JSON.stringify(ep.body) : undefined,
    });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual(forbidden);
  });

  it("silinmiş bağışçı tokeniyle 401 UNAUTHORIZED döner", async () => {
    const deletedToken = signToken({ id: "silinmis-bagisci-id", role: "donor" });
    const res = await fetch(`${baseUrl}/donors/me`, { headers: authHeader(deletedToken) });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual(unauthorized);
  });
});

describe("GET /api/donors/me", () => {
  it("bağışçı profilini docs/API.md biçiminde ve şifre olmadan döner", async () => {
    const res = await fetch(`${baseUrl}/donors/me`, { headers: authHeader(donorToken) });
    expect(res.status).toBe(200);
    const body = (await res.json()) as MeResponse;

    expect(body).toEqual({
      user: {
        id: donorUserId,
        name: "Ayşe Yılmaz",
        email: testEmail("donor"),
        phone: "+905551112233",
        role: "donor",
        createdAt: expect.any(String),
        donor: {
          bloodType: "O_NEG",
          latitude: DONOR_SPOT.latitude,
          longitude: DONOR_SPOT.longitude,
          isAvailable: true,
          gender: "female",
          birthDate: "1999-04-12",
          lastDonationDate: "2026-05-20",
        },
      },
    });
    expect(JSON.stringify(body)).not.toMatch(/password/i);
  });
});

describe("PUT /api/donors/me", () => {
  it("kısmi güncelleme yapar ve güncel profili döner", async () => {
    const res = await fetch(`${baseUrl}/donors/me`, {
      method: "PUT",
      headers: { "content-type": "application/json", ...authHeader(donorToken) },
      body: JSON.stringify({
        name: "  Ayşe Kaya  ",
        phone: "0555 999 88 77",
        bloodType: "O_POS",
        latitude: DONOR_SPOT.latitude + 0.01,
        longitude: DONOR_SPOT.longitude + 0.01,
        lastDonationDate: "2026-08-15",
      }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as MeResponse;

    expect(body.user.name).toBe("Ayşe Kaya");
    expect(body.user.phone).toBe("+905559998877");
    expect(body.user.donor).toMatchObject({
      bloodType: "O_POS",
      latitude: DONOR_SPOT.latitude + 0.01,
      longitude: DONOR_SPOT.longitude + 0.01,
      gender: "female",
      birthDate: "1999-04-12",
      lastDonationDate: "2026-08-15",
    });

    // Sonraki testler için konumu ve kan grubunu geri al
    const revertRes = await fetch(`${baseUrl}/donors/me`, {
      method: "PUT",
      headers: { "content-type": "application/json", ...authHeader(donorToken) },
      body: JSON.stringify({
        bloodType: "O_NEG",
        latitude: DONOR_SPOT.latitude,
        longitude: DONOR_SPOT.longitude,
      }),
    });
    expect(revertRes.status).toBe(200);
  });

  it("isteğe bağlı alanları null ile temizlemeye izin verir, telefon için null reddeder (B18)", async () => {
    const res = await fetch(`${baseUrl}/donors/me`, {
      method: "PUT",
      headers: { "content-type": "application/json", ...authHeader(donorToken) },
      body: JSON.stringify({ gender: null, lastDonationDate: null }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as MeResponse;
    expect(body.user.donor?.gender).toBeNull();
    expect(body.user.donor?.lastDonationDate).toBeNull();

    const nullPhoneRes = await fetch(`${baseUrl}/donors/me`, {
      method: "PUT",
      headers: { "content-type": "application/json", ...authHeader(donorToken) },
      body: JSON.stringify({ phone: null }),
    });
    expect(nullPhoneRes.status).toBe(400);
    expect(((await nullPhoneRes.json()) as ApiError).error.code).toBe("VALIDATION_ERROR");
  });

  it("boş gövdeyi 400 VALIDATION_ERROR ile reddeder", async () => {
    const res = await fetch(`${baseUrl}/donors/me`, {
      method: "PUT",
      headers: { "content-type": "application/json", ...authHeader(donorToken) },
      body: JSON.stringify({}),
    });
    expect(res.status).toBe(400);
    const body = (await res.json()) as ApiError;
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("sözleşmede olmayan alanları (email, role, isAvailable) reddeder", async () => {
    for (const payload of [
      { email: "yeni@example.com" },
      { role: "admin" },
      { isAvailable: false },
    ]) {
      const res = await fetch(`${baseUrl}/donors/me`, {
        method: "PUT",
        headers: { "content-type": "application/json", ...authHeader(donorToken) },
        body: JSON.stringify(payload),
      });
      expect(res.status).toBe(400);
      expect(((await res.json()) as ApiError).error.code).toBe("VALIDATION_ERROR");
    }
  });

  it("hatalı alan değerlerini details ile bildirir", async () => {
    const res = await fetch(`${baseUrl}/donors/me`, {
      method: "PUT",
      headers: { "content-type": "application/json", ...authHeader(donorToken) },
      body: JSON.stringify({ bloodType: "0-", latitude: 120, birthDate: "12-04-1999" }),
    });
    expect(res.status).toBe(400);
    const { error } = (await res.json()) as ApiError;
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(error.details?.map((d) => d.path).sort()).toEqual([
      "birthDate",
      "bloodType",
      "latitude",
    ]);
  });
});

describe("PATCH /api/donors/me/availability", () => {
  const requestBody = {
    patientBloodType: "A_POS",
    unitsNeeded: 1,
    hospitalName: "Test Hastanesi",
    ...DONOR_SPOT,
    urgency: "critical",
  };

  async function patchAvailability(body: unknown) {
    return fetch(`${baseUrl}/donors/me/availability`, {
      method: "PATCH",
      headers: { "content-type": "application/json", ...authHeader(donorToken) },
      body: JSON.stringify(body),
    });
  }

  async function postBloodRequest() {
    const res = await fetch(`${baseUrl}/requests`, {
      method: "POST",
      headers: { "content-type": "application/json", ...authHeader(requesterToken) },
      body: JSON.stringify(requestBody),
    });
    expect(res.status).toBe(201);
    const json = (await res.json()) as BloodRequestResponse;
    createdRequestIds.push(json.request.id);
    return json.request;
  }

  it("isAvailable false yapılınca yeni taleplerde eşleşmez, true yapılınca tekrar eşleşir", async () => {
    const offRes = await patchAvailability({ isAvailable: false });
    expect(offRes.status).toBe(200);
    const offBody = (await offRes.json()) as MeResponse;
    expect(offBody.user.donor?.isAvailable).toBe(false);

    const reqWhileOff = await postBloodRequest();
    expect(reqWhileOff.matchCount).toBe(0);

    const onRes = await patchAvailability({ isAvailable: true });
    expect(onRes.status).toBe(200);
    const onBody = (await onRes.json()) as MeResponse;
    expect(onBody.user.donor?.isAvailable).toBe(true);

    const reqWhileOn = await postBloodRequest();
    expect(reqWhileOn.matchCount).toBe(1);
  });

  it("e-posta gönderimi beklerken PATCH availability yanıtını geciktirmez ve eşleşmeyi hemen yazar", async () => {
    await waitForPendingNotifications();

    const offRes = await patchAvailability({ isAvailable: false });
    expect(offRes.status).toBe(200);

    const openRequest = await postBloodRequest();
    expect(openRequest.matchCount).toBe(0);

    let releaseEmail!: () => void;
    const pendingEmail = new Promise<void>((resolve) => {
      releaseEmail = resolve;
    });

    const originalMock = vi.mocked(sendEmergencyRequestEmail).getMockImplementation();
    vi.mocked(sendEmergencyRequestEmail).mockClear();
    vi.mocked(sendEmergencyRequestEmail).mockImplementation(async (payload) => {
      await pendingEmail;
      return {
        messageId: "delayed",
        previewUrl: false,
        accepted: [payload.to],
        rejected: [],
      };
    });

    try {
      const startedAt = Date.now();
      const onRes = await patchAvailability({ isAvailable: true });
      const elapsedMs = Date.now() - startedAt;

      expect(onRes.status).toBe(200);
      expect(elapsedMs).toBeLessThan(3_000);

      const matchCount = await prisma.match.count({
        where: { requestId: openRequest.id, donorId: donorUserId },
      });
      expect(matchCount).toBe(1);

      releaseEmail();
      await waitForPendingNotifications();
      expect(sendEmergencyRequestEmail).toHaveBeenCalledTimes(1);
      expect(sendEmergencyRequestEmail).toHaveBeenCalledWith(
        expect.objectContaining({ requestId: openRequest.id }),
        expect.anything(),
      );
    } finally {
      releaseEmail();
      await waitForPendingNotifications();
      if (originalMock) {
        vi.mocked(sendEmergencyRequestEmail).mockImplementation(originalMock);
      }
    }
  });

  it("boolean olmayan veya ek alan içeren gövdeyi 400 ile reddeder", async () => {
    for (const invalid of [{}, { isAvailable: "false" }, { isAvailable: true, extra: 1 }]) {
      const res = await patchAvailability(invalid);
      expect(res.status).toBe(400);
      expect(((await res.json()) as ApiError).error.code).toBe("VALIDATION_ERROR");
    }
  });
});

describe("GET /api/donors/me/matches", () => {
  let reqNewerId: string;
  let reqOlderId: string;
  let reqDeclinedId: string;
  let reqDonatedId: string;

  beforeAll(async () => {
    // Önceki testlerden kalan eşleşmeleri temizle ki liste deterministik olsun
    await prisma.match.deleteMany({ where: { donorId: donorUserId } });

    const baseExpires = new Date(Date.now() + 48 * 60 * 60 * 1000);

    const makeRequest = async (hospitalName: string, urgency: "critical" | "high" | "normal") => {
      const r = await prisma.bloodRequest.create({
        data: {
          requesterId: requesterUserId,
          patientBloodType: "A_POS",
          unitsNeeded: 2,
          hospitalName,
          latitude: DONOR_SPOT.latitude,
          longitude: DONOR_SPOT.longitude,
          urgency,
          status: "open",
          searchRadiusKm: 10,
          expiresAt: baseExpires,
        },
      });
      createdRequestIds.push(r.id);
      return r;
    };

    const rPending = await makeRequest("Pending Hastanesi", "normal");
    const rExpired = await makeRequest("Expired Hastanesi", "normal");
    const rOlder = await makeRequest("Eski Hastane", "high");
    const rDeclined = await makeRequest("Reddedilen Hastane", "normal");
    const rDonated = await makeRequest("Bağışlanan Hastane", "high");
    const rNewer = await makeRequest("Yeni Hastane", "critical");
    const rOtherDonor = await makeRequest("Başka Bağışçı Hastanesi", "critical");

    reqOlderId = rOlder.id;
    reqDeclinedId = rDeclined.id;
    reqDonatedId = rDonated.id;
    reqNewerId = rNewer.id;

    await prisma.match.createMany({
      data: [
        {
          requestId: rPending.id,
          donorId: donorUserId,
          rank: 1,
          distanceKm: 1.2,
          distanceSource: "haversine",
          status: "pending",
          notifiedAt: null,
        },
        {
          requestId: rExpired.id,
          donorId: donorUserId,
          rank: 1,
          distanceKm: 1.5,
          distanceSource: "haversine",
          status: "expired",
          notifiedAt: new Date("2026-10-20T10:00:00.000Z"),
        },
        {
          requestId: rOlder.id,
          donorId: donorUserId,
          rank: 2,
          distanceKm: 3.4,
          roadDistanceKm: null,
          distanceSource: "haversine",
          status: "accepted",
          notifiedAt: new Date("2026-10-21T10:00:00.000Z"),
        },
        {
          requestId: rDeclined.id,
          donorId: donorUserId,
          rank: 3,
          distanceKm: 4.5,
          roadDistanceKm: 5.2,
          distanceSource: "osrm",
          status: "declined",
          notifiedAt: new Date("2026-10-22T10:00:00.000Z"),
        },
        {
          requestId: rDonated.id,
          donorId: donorUserId,
          rank: 1,
          distanceKm: 2.1,
          roadDistanceKm: 2.8,
          distanceSource: "osrm",
          status: "donated",
          notifiedAt: new Date("2026-10-23T10:00:00.000Z"),
        },
        {
          requestId: rNewer.id,
          donorId: donorUserId,
          rank: 1,
          distanceKm: 2.4,
          roadDistanceKm: 3.1,
          distanceSource: "osrm",
          status: "notified",
          notifiedAt: new Date("2026-10-25T14:30:02.000Z"),
        },
        {
          requestId: rOtherDonor.id,
          donorId: otherDonorUserId,
          rank: 1,
          distanceKm: 1.0,
          distanceSource: "haversine",
          status: "notified",
          notifiedAt: new Date("2026-10-26T10:00:00.000Z"),
        },
      ],
    });
  });

  it("yalnızca bildirim gitmiş eşleşmeleri notifiedAt azalan sırada ve talep eden bilgisi olmadan döner", async () => {
    const res = await fetch(`${baseUrl}/donors/me/matches`, { headers: authHeader(donorToken) });
    expect(res.status).toBe(200);
    const body = (await res.json()) as DonorMatchesResponse;

    expect(body.matches.map((m) => m.request.id)).toEqual([
      reqNewerId,
      reqDonatedId,
      reqDeclinedId,
      reqOlderId,
    ]);
    expect(body.matches.map((m) => m.status)).toEqual([
      "notified",
      "donated",
      "declined",
      "accepted",
    ]);

    const [first] = body.matches;
    expect(first).toEqual({
      id: expect.any(String),
      status: "notified",
      rank: 1,
      distanceKm: 2.4,
      roadDistanceKm: 3.1,
      notifiedAt: "2026-10-25T14:30:02.000Z",
      request: {
        id: reqNewerId,
        patientBloodType: "A_POS",
        unitsNeeded: 2,
        hospitalName: "Yeni Hastane",
        latitude: DONOR_SPOT.latitude,
        longitude: DONOR_SPOT.longitude,
        urgency: "critical",
        status: "open",
        createdAt: expect.any(String),
        expiresAt: expect.any(String),
      },
    });

    // Talep edenin adı, e-postası, telefonu ya da requesterId kesinlikle dönmez
    const raw = JSON.stringify(body);
    expect(raw).not.toContain("Mehmet Talep");
    expect(raw).not.toContain(testEmail("requester"));
    expect(raw).not.toContain("+905550009988");
    expect(raw).not.toContain("requesterId");
    for (const m of body.matches) {
      expect(Object.keys(m.request).sort()).toEqual([
        "createdAt",
        "expiresAt",
        "hospitalName",
        "id",
        "latitude",
        "longitude",
        "patientBloodType",
        "status",
        "unitsNeeded",
        "urgency",
      ]);
    }
  });

  it("eşleşmesi olmayan bağışçı için boş liste döner", async () => {
    const emptyDonor = await prisma.user.create({
      data: {
        name: "Eşleşmesiz Bağışçı",
        email: testEmail("empty-donor"),
        passwordHash: "test",
        role: "donor",
        donor: {
          create: {
            bloodType: "AB_NEG",
            latitude: 41.5,
            longitude: 43.5,
          },
        },
      },
    });
    const token = signToken({ id: emptyDonor.id, role: "donor" });

    const res = await fetch(`${baseUrl}/donors/me/matches`, { headers: authHeader(token) });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ matches: [] });
  });
});
