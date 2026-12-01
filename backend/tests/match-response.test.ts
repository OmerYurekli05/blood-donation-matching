import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import jwt from "jsonwebtoken";
import type {
  ApiError,
  BloodRequestResponse,
  RespondMatchByTokenResponse,
  RespondMatchResponse,
} from "@bdm/shared";
import { createApp } from "../src/app.ts";
import { env } from "../src/config/env.ts";
import { prisma } from "../src/lib/prisma.ts";
import { sendEmergencyRequestEmail } from "../src/services/email.ts";
import { getRoadDistances } from "../src/services/matching/osrm.ts";
import {
  MATCH_ALREADY_RESPONDED_MESSAGE,
  MATCH_EXPIRED_MESSAGE,
  respondToMatch,
} from "../src/services/match-response.ts";
import { signToken } from "../src/utils/jwt.ts";
import {
  MATCH_RESPONSE_PURPOSE,
  signMatchResponseToken,
  verifyMatchResponseToken,
} from "../src/utils/match-token.ts";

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
}));

const SPOT = { latitude: 40.9, longitude: 43.8 };
const EMAIL_SUFFIX = `-${Date.now()}@match-response.test`;
const testEmail = (key: string) => `${key}${EMAIL_SUFFIX}`;

let server: Server;
let baseUrl: string;
let donorId: string;
let donorToken: string;
let otherDonorId: string;
let otherDonorToken: string;
let requesterId: string;
let requesterToken: string;
const createdRequestIds: string[] = [];

const authHeader = (token: string) => ({ authorization: `Bearer ${token}` });

async function createMatchFixture(overrides?: {
  requestStatus?: "open" | "fulfilled" | "cancelled" | "expired";
  expiresAt?: Date;
  unitsNeeded?: number;
  hospitalName?: string;
  matchStatus?: "pending" | "notified" | "accepted" | "declined" | "expired" | "donated";
  targetDonorId?: string;
}) {
  const request = await prisma.bloodRequest.create({
    data: {
      requesterId,
      patientBloodType: "A_POS",
      unitsNeeded: overrides?.unitsNeeded ?? 1,
      hospitalName: overrides?.hospitalName ?? "Balcalı Hastanesi",
      latitude: SPOT.latitude,
      longitude: SPOT.longitude,
      urgency: "critical",
      status: overrides?.requestStatus ?? "open",
      searchRadiusKm: 5,
      expiresAt: overrides?.expiresAt ?? new Date(Date.now() + 48 * 60 * 60 * 1000),
    },
  });
  createdRequestIds.push(request.id);

  const matchStatus = overrides?.matchStatus ?? "notified";
  const match = await prisma.match.create({
    data: {
      requestId: request.id,
      donorId: overrides?.targetDonorId ?? donorId,
      rank: 1,
      distanceKm: 2.1,
      distanceSource: "haversine",
      status: matchStatus,
      notifiedAt: matchStatus === "pending" ? null : new Date(),
    },
  });

  return { request, match };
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
  const donor = await prisma.user.create({
    data: {
      name: "Yanıt Bağışçı",
      email: testEmail("donor"),
      passwordHash: "test",
      role: "donor",
      donor: {
        create: {
          bloodType: "O_NEG",
          latitude: SPOT.latitude,
          longitude: SPOT.longitude,
          isAvailable: true,
        },
      },
    },
  });
  donorId = donor.id;
  donorToken = signToken({ id: donor.id, role: "donor" });

  const otherDonor = await prisma.user.create({
    data: {
      name: "Başka Bağışçı",
      email: testEmail("other-donor"),
      passwordHash: "test",
      role: "donor",
      donor: {
        create: {
          bloodType: "A_POS",
          latitude: 41.9,
          longitude: 43.8,
          isAvailable: false,
        },
      },
    },
  });
  otherDonorId = otherDonor.id;
  otherDonorToken = signToken({ id: otherDonor.id, role: "donor" });

  const requester = await prisma.user.create({
    data: {
      name: "Talep Eden",
      email: testEmail("requester"),
      passwordHash: "test",
      role: "requester",
    },
  });
  requesterId = requester.id;
  requesterToken = signToken({ id: requester.id, role: "requester" });

  server = createApp({ corsOrigin: "http://localhost:5173" }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}/api`;
});

afterAll(async () => {
  if (createdRequestIds.length > 0) {
    await prisma.bloodRequest.deleteMany({ where: { id: { in: createdRequestIds } } });
  }
  await prisma.user.deleteMany({ where: { email: { endsWith: EMAIL_SUFFIX } } });
  await prisma.$disconnect();
  server.close();
});

describe("İmzalı eşleşme yanıt token'ı (utils/match-token.ts)", () => {
  it("geçerli token üretir ve matchId ile doğrular", () => {
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    const token = signMatchResponseToken("match-123", expiresAt);
    expect(verifyMatchResponseToken(token)).toEqual({ matchId: "match-123" });
  });

  it("süresi dolmuş token için TokenExpiredError fırlatır", () => {
    const expiredAt = new Date(Date.now() - 60 * 1000);
    const token = signMatchResponseToken("match-expired", expiredAt);
    expect(() => verifyMatchResponseToken(token)).toThrow(jwt.TokenExpiredError);
  });

  it("farklı anahtarla imzalanmış veya purpose alanı uyumsuz token'ı reddeder", () => {
    const wrongSecret = jwt.sign({ purpose: MATCH_RESPONSE_PURPOSE }, "yanlis-anahtar", {
      subject: "match-123",
      expiresIn: "1h",
    });
    const wrongPurpose = jwt.sign({ purpose: "other-purpose" }, env.JWT_SECRET, {
      subject: "match-123",
      expiresIn: "1h",
    });
    const loginToken = signToken({ id: donorId, role: "donor" });

    expect(() => verifyMatchResponseToken(wrongSecret)).toThrow();
    expect(() => verifyMatchResponseToken(wrongPurpose)).toThrow();
    expect(() => verifyMatchResponseToken(loginToken)).toThrow();
  });

  it("match-response token'ı requireAuth giriş middleware'i tarafından 401 ile reddedilir", async () => {
    const matchToken = signMatchResponseToken(donorId, new Date(Date.now() + 3600 * 1000));
    const res = await fetch(`${baseUrl}/auth/me`, { headers: authHeader(matchToken) });
    expect(res.status).toBe(401);
    expect(((await res.json()) as ApiError).error.code).toBe("UNAUTHORIZED");

    // role alanı eklenmiş olsa bile purpose taşıyan token yine reddedilir
    const forgedToken = jwt.sign(
      { role: "donor", purpose: MATCH_RESPONSE_PURPOSE },
      env.JWT_SECRET,
      { subject: donorId, expiresIn: "1h" },
    );
    const forgedRes = await fetch(`${baseUrl}/donors/me`, { headers: authHeader(forgedToken) });
    expect(forgedRes.status).toBe(401);
  });
});

describe("respondToMatch servisi (N4+N5)", () => {
  it("notified eşleşmeyi accept yapınca accepted ve respondedAt kaydeder; talep open kalır", async () => {
    const { request, match } = await createMatchFixture({ unitsNeeded: 1 });
    const res = await respondToMatch(match.id, "accept", { donorId });

    expect(res.match.id).toBe(match.id);
    expect(res.match.status).toBe("accepted");
    expect(new Date(res.match.respondedAt).toISOString()).toBe(res.match.respondedAt);
    expect(res.request.id).toBe(request.id);
    expect(res.request.status).toBe("open");

    // Kabul sayısı unitsNeeded'a ulaşsa da talep kapatılmaz (M8 kapatır)
    const savedRequest = await prisma.bloodRequest.findUniqueOrThrow({ where: { id: request.id } });
    expect(savedRequest.status).toBe("open");
  });

  it("notified eşleşmeyi decline yapınca declined olur ve ikinci yanıtta 409 INVALID_STATUS döner", async () => {
    const { match } = await createMatchFixture();
    const first = await respondToMatch(match.id, "decline");
    expect(first.match.status).toBe("declined");

    await expect(respondToMatch(match.id, "accept")).rejects.toMatchObject({
      status: 409,
      code: "INVALID_STATUS",
      message: MATCH_ALREADY_RESPONDED_MESSAGE,
    });

    // Durum değişmemeli
    const saved = await prisma.match.findUniqueOrThrow({ where: { id: match.id } });
    expect(saved.status).toBe("declined");
  });

  it("kapalı veya süresi dolmuş talepte 409 INVALID_STATUS ('Bu talep artık geçerli değil.') döner", async () => {
    const closedFixture = await createMatchFixture({ requestStatus: "fulfilled" });
    await expect(respondToMatch(closedFixture.match.id, "accept")).rejects.toMatchObject({
      status: 409,
      code: "INVALID_STATUS",
      message: MATCH_EXPIRED_MESSAGE,
    });

    const expiredFixture = await createMatchFixture({
      expiresAt: new Date(Date.now() - 60 * 1000),
    });
    await expect(respondToMatch(expiredFixture.match.id, "accept")).rejects.toMatchObject({
      status: 409,
      code: "INVALID_STATUS",
      message: MATCH_EXPIRED_MESSAGE,
    });
  });

  it("eşleşme yoksa veya başka bağışçıya aitse 404 NOT_FOUND döner", async () => {
    const { match } = await createMatchFixture({ targetDonorId: otherDonorId });
    await expect(respondToMatch("olmayan-match-id", "accept")).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
    });
    await expect(respondToMatch(match.id, "accept", { donorId })).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
    });
  });
});

describe("GET /api/matches/respond (durum değiştirmeden onay sayfasına yönlendirme)", () => {
  const expectedBase = env.APP_URL.replace(/\/$/, "");

  async function getRespond(query: string) {
    return fetch(`${baseUrl}/matches/respond${query}`, { redirect: "manual" });
  }

  it("geçerli accept ve decline linkleri açılınca durumu değiştirmez, /respond/confirm sayfasına yönlendirir", async () => {
    const { request, match } = await createMatchFixture({ hospitalName: "Balcalı Hastanesi" });
    const token = signMatchResponseToken(match.id, request.expiresAt);

    // E-posta güvenlik tarayıcısı her iki linki peş peşe açsa bile durum değişmemeli
    const resAccept = await getRespond(`?token=${encodeURIComponent(token)}&answer=accept`);
    expect(resAccept.status).toBe(302);
    const locAccept = new URL(resAccept.headers.get("location")!);
    expect(`${locAccept.origin}${locAccept.pathname}`).toBe(`${expectedBase}/respond/confirm`);
    expect(locAccept.searchParams.get("token")).toBe(token);
    expect(locAccept.searchParams.get("answer")).toBe("accept");
    expect(locAccept.searchParams.get("hospital")).toBe("Balcalı Hastanesi");

    const resDecline = await getRespond(`?token=${encodeURIComponent(token)}&answer=decline`);
    expect(resDecline.status).toBe(302);
    const locDecline = new URL(resDecline.headers.get("location")!);
    expect(`${locDecline.origin}${locDecline.pathname}`).toBe(`${expectedBase}/respond/confirm`);
    expect(locDecline.searchParams.get("answer")).toBe("decline");
    expect(locDecline.searchParams.get("hospital")).toBe("Balcalı Hastanesi");

    const saved = await prisma.match.findUniqueOrThrow({ where: { id: match.id } });
    expect(saved.status).toBe("notified");
    expect(saved.respondedAt).toBeNull();
  });

  it("zaten yanıtlanmış eşleşmede doğrudan /respond?result=already yönlendirmesi yapar", async () => {
    const { request, match } = await createMatchFixture({ matchStatus: "accepted" });
    const token = signMatchResponseToken(match.id, request.expiresAt);

    const res = await getRespond(`?token=${encodeURIComponent(token)}&answer=decline`);
    expect(res.status).toBe(302);
    const loc = new URL(res.headers.get("location")!);
    expect(`${loc.origin}${loc.pathname}`).toBe(`${expectedBase}/respond`);
    expect(loc.searchParams.get("result")).toBe("already");
  });

  it("süresi dolmuş token veya kapalı talepte 302 ile expired yönlendirmesi yapar", async () => {
    const { match } = await createMatchFixture();
    const expiredToken = signMatchResponseToken(match.id, new Date(Date.now() - 60 * 1000));
    const resExpiredToken = await getRespond(
      `?token=${encodeURIComponent(expiredToken)}&answer=accept`,
    );
    expect(resExpiredToken.status).toBe(302);
    expect(new URL(resExpiredToken.headers.get("location")!).searchParams.get("result")).toBe(
      "expired",
    );

    const closed = await createMatchFixture({ requestStatus: "cancelled" });
    const closedToken = signMatchResponseToken(closed.match.id, closed.request.expiresAt);
    const resClosed = await getRespond(`?token=${encodeURIComponent(closedToken)}&answer=accept`);
    expect(resClosed.status).toBe(302);
    expect(new URL(resClosed.headers.get("location")!).searchParams.get("result")).toBe("expired");
  });

  it("geçersiz token, hatalı answer veya eksik parametrede 302 ile invalid yönlendirmesi yapar", async () => {
    for (const query of [
      "",
      "?token=bozuk.token&answer=accept",
      `?token=${encodeURIComponent(donorToken)}&answer=accept`,
      `?token=${encodeURIComponent(signMatchResponseToken("olmayan-id", new Date(Date.now() + 3600 * 1000)))}&answer=accept`,
      `?token=${encodeURIComponent(signMatchResponseToken("x", new Date(Date.now() + 3600 * 1000)))}&answer=bilinmeyen`,
    ]) {
      const res = await getRespond(query);
      expect(res.status).toBe(302);
      expect(new URL(res.headers.get("location")!).searchParams.get("result")).toBe("invalid");
    }
  });
});

describe("POST /api/matches/respond (onay sayfasından imzalı token ile yanıt)", () => {
  async function postRespondByToken(body: unknown) {
    return fetch(`${baseUrl}/matches/respond`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  it("geçerli accept isteğinde eşleşmeyi accepted yapar, ikinci istekte already döner", async () => {
    const { request, match } = await createMatchFixture({ hospitalName: "Balcalı Hastanesi" });
    const token = signMatchResponseToken(match.id, request.expiresAt);

    const res1 = await postRespondByToken({ token, answer: "accept" });
    expect(res1.status).toBe(200);
    const body1 = (await res1.json()) as RespondMatchByTokenResponse;
    expect(body1.result).toBe("accepted");
    expect(body1.hospitalName).toBe("Balcalı Hastanesi");
    expect(body1.match?.status).toBe("accepted");

    const res2 = await postRespondByToken({ token, answer: "decline" });
    expect(res2.status).toBe(200);
    const body2 = (await res2.json()) as RespondMatchByTokenResponse;
    expect(body2.result).toBe("already");

    const saved = await prisma.match.findUniqueOrThrow({ where: { id: match.id } });
    expect(saved.status).toBe("accepted");
    expect(saved.respondedAt).not.toBeNull();
  });

  it("geçerli decline isteğinde eşleşmeyi declined yapar", async () => {
    const { request, match } = await createMatchFixture();
    const token = signMatchResponseToken(match.id, request.expiresAt);

    const res = await postRespondByToken({ token, answer: "decline" });
    expect(res.status).toBe(200);
    const body = (await res.json()) as RespondMatchByTokenResponse;
    expect(body.result).toBe("declined");

    const saved = await prisma.match.findUniqueOrThrow({ where: { id: match.id } });
    expect(saved.status).toBe("declined");
  });

  it("süresi dolmuş token veya kapalı talepte result: expired döner", async () => {
    const { match } = await createMatchFixture();
    const expiredToken = signMatchResponseToken(match.id, new Date(Date.now() - 60 * 1000));
    const res1 = await postRespondByToken({ token: expiredToken, answer: "accept" });
    expect(res1.status).toBe(200);
    expect(((await res1.json()) as RespondMatchByTokenResponse).result).toBe("expired");

    const closed = await createMatchFixture({ requestStatus: "cancelled" });
    const closedToken = signMatchResponseToken(closed.match.id, closed.request.expiresAt);
    const res2 = await postRespondByToken({ token: closedToken, answer: "accept" });
    expect(res2.status).toBe(200);
    expect(((await res2.json()) as RespondMatchByTokenResponse).result).toBe("expired");
  });

  it("geçersiz token ile result: invalid, eksik/hatalı gövdede 400 VALIDATION_ERROR döner", async () => {
    for (const badToken of [
      "bozuk.token",
      donorToken,
      signMatchResponseToken("olmayan-id", new Date(Date.now() + 3600 * 1000)),
    ]) {
      const res = await postRespondByToken({ token: badToken, answer: "accept" });
      expect(res.status).toBe(200);
      expect(((await res.json()) as RespondMatchByTokenResponse).result).toBe("invalid");
    }

    const badBody = await postRespondByToken({ token: "", answer: "evet" });
    expect(badBody.status).toBe(400);
    expect(((await badBody.json()) as ApiError).error.code).toBe("VALIDATION_ERROR");
  });
});

describe("POST /api/matches/:id/respond (panelden yanıt)", () => {
  it("token yoksa 401, requester tokeniyle 403 döner", async () => {
    const { match } = await createMatchFixture();

    const noAuth = await fetch(`${baseUrl}/matches/${match.id}/respond`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ answer: "accept" }),
    });
    expect(noAuth.status).toBe(401);

    const asRequester = await fetch(`${baseUrl}/matches/${match.id}/respond`, {
      method: "POST",
      headers: { "content-type": "application/json", ...authHeader(requesterToken) },
      body: JSON.stringify({ answer: "accept" }),
    });
    expect(asRequester.status).toBe(403);
  });

  it("başka bağışçının eşleşmesinde 404, hatalı gövdede 400 döner", async () => {
    const { match } = await createMatchFixture({ targetDonorId: donorId });

    const otherRes = await fetch(`${baseUrl}/matches/${match.id}/respond`, {
      method: "POST",
      headers: { "content-type": "application/json", ...authHeader(otherDonorToken) },
      body: JSON.stringify({ answer: "accept" }),
    });
    expect(otherRes.status).toBe(404);

    const badBody = await fetch(`${baseUrl}/matches/${match.id}/respond`, {
      method: "POST",
      headers: { "content-type": "application/json", ...authHeader(donorToken) },
      body: JSON.stringify({ answer: "evet" }),
    });
    expect(badBody.status).toBe(400);
    expect(((await badBody.json()) as ApiError).error.code).toBe("VALIDATION_ERROR");
  });

  it("bağışçı kendi eşleşmesini kabul edince 200 { match, request } döner, tekrar denemede 409", async () => {
    const { request, match } = await createMatchFixture({ hospitalName: "Adana Şehir Hastanesi" });

    const res = await fetch(`${baseUrl}/matches/${match.id}/respond`, {
      method: "POST",
      headers: { "content-type": "application/json", ...authHeader(donorToken) },
      body: JSON.stringify({ answer: "accept" }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as RespondMatchResponse;
    expect(body).toEqual({
      match: {
        id: match.id,
        status: "accepted",
        respondedAt: expect.any(String),
      },
      request: {
        id: request.id,
        hospitalName: "Adana Şehir Hastanesi",
        patientBloodType: "A_POS",
        unitsNeeded: 1,
        urgency: "critical",
        status: "open",
        expiresAt: request.expiresAt.toISOString(),
      },
    });

    const repeat = await fetch(`${baseUrl}/matches/${match.id}/respond`, {
      method: "POST",
      headers: { "content-type": "application/json", ...authHeader(donorToken) },
      body: JSON.stringify({ answer: "decline" }),
    });
    expect(repeat.status).toBe(409);
    expect(((await repeat.json()) as ApiError).error.code).toBe("INVALID_STATUS");
  });
});

describe("Uçtan uca bildirim e-postası yanıt linkleri (N3 + N4)", () => {
  // B16: önceki testlerin talepleri saatlik talep sınırını doldurmasın
  beforeAll(async () => {
    await prisma.bloodRequest.deleteMany({ where: { requesterId } });
  });

  it("talep oluşturulunca e-postaya geçerli acceptUrl/declineUrl konur ve tıklanınca eşleşme accepted olur", async () => {
    const res = await fetch(`${baseUrl}/requests`, {
      method: "POST",
      headers: { "content-type": "application/json", ...authHeader(requesterToken) },
      body: JSON.stringify({
        patientBloodType: "A_POS",
        unitsNeeded: 1,
        hospitalName: "Çukurova Hastanesi",
        ...SPOT,
        urgency: "critical",
      }),
    });
    expect(res.status).toBe(201);
    const { request } = (await res.json()) as BloodRequestResponse;
    createdRequestIds.push(request.id);

    expect(sendEmergencyRequestEmail).toHaveBeenCalledTimes(1);
    const payload = vi.mocked(sendEmergencyRequestEmail).mock.calls[0][0];
    expect(payload.acceptUrl).toBeDefined();
    expect(payload.declineUrl).toBeDefined();

    const acceptParsed = new URL(payload.acceptUrl!);
    expect(acceptParsed.pathname).toBe("/api/matches/respond");
    expect(acceptParsed.searchParams.get("answer")).toBe("accept");

    const token = acceptParsed.searchParams.get("token")!;
    const clickRes = await fetch(
      `${baseUrl}/matches/respond?token=${encodeURIComponent(token)}&answer=accept`,
      { redirect: "manual" },
    );
    expect(clickRes.status).toBe(302);
    const location = new URL(clickRes.headers.get("location")!);
    expect(location.pathname).toBe("/respond/confirm");
    expect(location.searchParams.get("token")).toBe(token);
    expect(location.searchParams.get("answer")).toBe("accept");
    expect(location.searchParams.get("hospital")).toBe("Çukurova Hastanesi");

    // GET tek başına durumu değiştirmemeli
    const matchesBeforeConfirm = await prisma.match.findMany({ where: { requestId: request.id } });
    expect(matchesBeforeConfirm).toHaveLength(1);
    expect(matchesBeforeConfirm[0].status).toBe("notified");
    expect(matchesBeforeConfirm[0].respondedAt).toBeNull();

    // Onay butonunun gönderdiği POST isteği durumu accepted yapmalı
    const confirmRes = await fetch(`${baseUrl}/matches/respond`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, answer: "accept" }),
    });
    expect(confirmRes.status).toBe(200);
    const confirmBody = (await confirmRes.json()) as RespondMatchByTokenResponse;
    expect(confirmBody.result).toBe("accepted");
    expect(confirmBody.hospitalName).toBe("Çukurova Hastanesi");

    const matches = await prisma.match.findMany({ where: { requestId: request.id } });
    expect(matches).toHaveLength(1);
    expect(matches[0].status).toBe("accepted");
    expect(matches[0].respondedAt).not.toBeNull();
  });
});
