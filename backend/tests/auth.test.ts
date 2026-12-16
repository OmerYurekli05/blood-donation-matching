import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import bcrypt from "bcryptjs";
import type { ApiError, AuthResponse, MeResponse } from "@bdm/shared";
import { createApp } from "../src/app.ts";
import { prisma } from "../src/lib/prisma.ts";
import { signToken, verifyToken } from "../src/utils/jwt.ts";
import { sendEmergencyRequestEmail } from "../src/services/email.ts";
import { matchDonorToOpenRequests, waitForPendingNotifications } from "../src/services/rematch.ts";

vi.mock("../src/services/email.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/services/email.ts")>()),
  getTransporter: vi.fn().mockResolvedValue({}),
  sendEmergencyRequestEmail: vi.fn().mockResolvedValue({
    messageId: "rematch",
    previewUrl: false,
  }),
}));

// Bu testler yerel veritabanını kullanır (npm run db:setup). Oluşturulan kullanıcılar
// bu son eke göre ayırt edilir ve testlerin sonunda silinir.
const EMAIL_SUFFIX = `-${Date.now()}@register.test`;
const email = (name: string) => `${name}${EMAIL_SUFFIX}`;

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  server = createApp({ corsOrigin: "http://localhost:5173" }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}/api`;
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: EMAIL_SUFFIX } } });
  await prisma.$disconnect();
  server.close();
});

function postRegister(body: unknown) {
  return fetch(`${baseUrl}/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

const donorBody = (emailAddress: string) => ({
  name: "Ayşe Yılmaz",
  email: emailAddress,
  password: "Guclu.Sifre1",
  phone: "+905551112233",
  role: "donor",
  donor: {
    bloodType: "O_NEG",
    latitude: 37.0017,
    longitude: 35.3289,
    gender: "female",
    birthDate: "1999-04-12",
    lastDonationDate: "2026-05-20",
  },
});

describe("POST /api/auth/register", () => {
  it("yeni bağışçıyı yalnızca açık ve geçerli talebe ekler, bildirir ve tekrarlamaz", async () => {
    const requester = await prisma.user.create({
      data: { email: email("m7-requester"), name: "M7", role: "requester", passwordHash: "unused" },
    });
    const request = {
      requesterId: requester.id,
      patientBloodType: "A_POS",
      unitsNeeded: 1,
      hospitalName: "M7",
      latitude: 0,
      longitude: 0,
      urgency: "critical",
      searchRadiusKm: 5,
      expiresAt: new Date(Date.now() + 60_000),
    } as const;
    const open = await prisma.bloodRequest.create({ data: request });
    await prisma.bloodRequest.create({ data: { ...request, status: "cancelled" } });
    await prisma.bloodRequest.create({
      data: { ...request, expiresAt: new Date(Date.now() - 60_000) },
    });

    vi.mocked(sendEmergencyRequestEmail).mockClear();
    const registration = donorBody(email("m7-donor"));
    const res = await postRegister({
      ...registration,
      donor: { ...registration.donor, latitude: 0, longitude: 0, lastDonationDate: undefined },
    });
    expect(res.status).toBe(201);
    const { user } = (await res.json()) as AuthResponse;
    await matchDonorToOpenRequests(user.id);
    await waitForPendingNotifications();

    const matches = await prisma.match.findMany({ where: { donorId: user.id } });
    expect(matches).toMatchObject([
      { requestId: open.id, status: "notified", rank: 1, distanceKm: 0 },
    ]);
    expect(sendEmergencyRequestEmail).toHaveBeenCalledTimes(1);
    expect(sendEmergencyRequestEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: user.email, requestId: open.id }),
      expect.anything(),
    );
    const details = await fetch(`${baseUrl}/requests/${open.id}/matches`, {
      headers: { authorization: `Bearer ${signToken(requester)}` },
    });
    expect(details.status).toBe(200);
    expect(await details.json()).toMatchObject({ matches: [{ donor: { id: user.id } }] });
  });

  it("bağışçıyı kaydeder, 201 ile token ve sözleşmedeki kullanıcıyı döner", async () => {
    const res = await postRegister(donorBody(email("ayse")));
    expect(res.status).toBe(201);
    const body = (await res.json()) as AuthResponse;

    expect(body.user).toEqual({
      id: expect.any(String),
      name: "Ayşe Yılmaz",
      email: email("ayse"),
      phone: "+905551112233",
      role: "donor",
      createdAt: expect.any(String),
      donor: {
        bloodType: "O_NEG",
        latitude: 37.0017,
        longitude: 35.3289,
        isAvailable: true,
        gender: "female",
        birthDate: "1999-04-12",
        lastDonationDate: "2026-05-20",
      },
    });
    expect(new Date(body.user.createdAt).toISOString()).toBe(body.user.createdAt);
    expect(verifyToken(body.token)).toEqual({ sub: body.user.id, role: "donor" });
    expect(JSON.stringify(body)).not.toMatch(/password/i);
  });

  it("şifreyi bcrypt özeti olarak saklar, düz metin saklamaz", async () => {
    const res = await postRegister(donorBody(email("hash")));
    const { user } = (await res.json()) as AuthResponse;

    const saved = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(saved.passwordHash).not.toBe("Guclu.Sifre1");
    expect(saved.passwordHash).toMatch(/^\$2[aby]\$10\$/);
    expect(await bcrypt.compare("Guclu.Sifre1", saved.passwordHash)).toBe(true);
  });

  it("isteğe bağlı alanlar olmadan bağışçıyı kaydeder, eksikler null döner", async () => {
    const res = await postRegister({
      name: "Ali Demir",
      email: email("ali"),
      password: "Guclu.Sifre1",
      phone: "0555 111 22 33",
      role: "donor",
      donor: { bloodType: "A_POS", latitude: 37, longitude: 35.3 },
    });
    expect(res.status).toBe(201);
    const { user } = (await res.json()) as AuthResponse;
    expect(user.phone).toBe("+905551112233");
    expect(user.donor).toMatchObject({ gender: null, birthDate: null, lastDonationDate: null });
  });

  it("telefonsuz veya geçersiz telefonlu bağışçı kaydı 400 VALIDATION_ERROR döner (B18)", async () => {
    const { phone: _phone, ...withoutPhone } = donorBody(email("telefonsuz"));
    const resMissing = await postRegister(withoutPhone);
    expect(resMissing.status).toBe(400);
    const missingBody = (await resMissing.json()) as ApiError;
    expect(missingBody.error.code).toBe("VALIDATION_ERROR");
    expect(missingBody.error.details?.some((d) => d.path === "phone")).toBe(true);

    const resInvalid = await postRegister({
      ...donorBody(email("hatali-tel")),
      phone: "0212 111 22 33",
    });
    expect(resInvalid.status).toBe(400);
    const invalidBody = (await resInvalid.json()) as ApiError;
    expect(invalidBody.error.code).toBe("VALIDATION_ERROR");
    expect(invalidBody.error.details?.find((d) => d.path === "phone")?.message).toBe(
      "Telefon numarası 05XX XXX XX XX biçiminde olmalı.",
    );
  });

  it("talep eden telefonsuz kaydolabilir (B18)", async () => {
    const res = await postRegister({
      name: "Mehmet Talep",
      email: email("talep-telefonsuz"),
      password: "Guclu.Sifre1",
      role: "requester",
    });
    expect(res.status).toBe(201);
    const { user } = (await res.json()) as AuthResponse;
    expect(user.role).toBe("requester");
    expect(user.phone).toBeNull();
    expect(user.donor).toBeNull();
  });

  it("e-postayı küçük harfe çevirip saklar", async () => {
    const res = await postRegister(donorBody(email("BUYUK").toUpperCase()));
    const { user } = (await res.json()) as AuthResponse;
    expect(user.email).toBe(email("buyuk"));
  });

  it("aynı e-posta ikinci kez kaydedilirse 409 EMAIL_TAKEN döner", async () => {
    expect((await postRegister(donorBody(email("tekrar")))).status).toBe(201);

    // Büyük/küçük harf farkı da aynı e-posta sayılır.
    const res = await postRegister(donorBody(email("TEKRAR").toUpperCase()));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      error: { code: "EMAIL_TAKEN", message: "Bu e-posta adresiyle kayıtlı bir kullanıcı var." },
    });
    expect(await prisma.user.count({ where: { email: email("tekrar") } })).toBe(1);
  });

  it("bağışçı donor nesnesi olmadan 400 VALIDATION_ERROR döner ve kayıt oluşmaz", async () => {
    const { donor: _donor, ...body } = donorBody(email("eksik"));
    const res = await postRegister(body);
    expect(res.status).toBe(400);
    expect(((await res.json()) as ApiError).error.code).toBe("VALIDATION_ERROR");
    expect(await prisma.user.count({ where: { email: email("eksik") } })).toBe(0);
  });

  it("hatalı alanları details içinde yoluyla bildirir", async () => {
    const body = donorBody(email("hatali"));
    const res = await postRegister({
      ...body,
      password: "kisa",
      donor: { ...body.donor, latitude: 120 },
    });
    expect(res.status).toBe(400);
    const { error } = (await res.json()) as ApiError;
    expect(error.details?.map((d) => d.path).sort()).toEqual(["donor.latitude", "password"]);
  });
});

function postLogin(body: unknown) {
  return fetch(`${baseUrl}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function getMe(token?: string) {
  return fetch(`${baseUrl}/auth/me`, {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
}

const invalidCredentials = {
  error: { code: "INVALID_CREDENTIALS", message: "E-posta veya şifre hatalı." },
};
const unauthorized = { error: { code: "UNAUTHORIZED", message: "Oturum açmanız gerekiyor." } };

describe("POST /api/auth/login", () => {
  let registered: AuthResponse;

  beforeAll(async () => {
    registered = (await (await postRegister(donorBody(email("giris")))).json()) as AuthResponse;
  });

  it("doğru e-posta ve şifreyle 200, token ve kayıttaki kullanıcıyı döner", async () => {
    const res = await postLogin({ email: email("giris"), password: "Guclu.Sifre1" });
    expect(res.status).toBe(200);
    const body = (await res.json()) as AuthResponse;
    expect(body.user).toEqual(registered.user);
    expect(verifyToken(body.token)).toEqual({ sub: registered.user.id, role: "donor" });
    expect(JSON.stringify(body)).not.toMatch(/password/i);
  });

  it("e-postadaki büyük harf ve boşlukları yok sayar", async () => {
    const res = await postLogin({
      email: `  ${email("GIRIS").toUpperCase()} `,
      password: "Guclu.Sifre1",
    });
    expect(res.status).toBe(200);
  });

  it("yanlış şifrede 401 INVALID_CREDENTIALS döner", async () => {
    const res = await postLogin({ email: email("giris"), password: "Yanlis.Sifre1" });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual(invalidCredentials);
  });

  it("olmayan e-postada yanlış şifreyle aynı yanıtı döner (hangisi olduğu söylenmez)", async () => {
    const res = await postLogin({ email: email("olmayan"), password: "Guclu.Sifre1" });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual(invalidCredentials);
  });

  it("eksik alanlarda 400 VALIDATION_ERROR döner", async () => {
    const res = await postLogin({ email: "gecersiz" });
    expect(res.status).toBe(400);
    const { error } = (await res.json()) as ApiError;
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(error.details?.map((d) => d.path).sort()).toEqual(["email", "password"]);
  });
});

describe("GET /api/auth/me", () => {
  it("token yoksa 401 UNAUTHORIZED döner", async () => {
    const res = await getMe();
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual(unauthorized);
  });

  it("geçersiz token ile 401 döner", async () => {
    const res = await getMe("bozuk.token.degeri");
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual(unauthorized);
  });

  it("geçerli token ile 200 ve oturumdaki kullanıcıyı döner", async () => {
    const { token, user } = (await (
      await postRegister(donorBody(email("ben")))
    ).json()) as AuthResponse;
    const res = await getMe(token);
    expect(res.status).toBe(200);
    const body = (await res.json()) as MeResponse;
    expect(body).toEqual({ user });
    expect(JSON.stringify(body)).not.toMatch(/password/i);
  });

  it("kullanıcı silinmişse token geçerli olsa da 401 döner", async () => {
    const res = await getMe(signToken({ id: "silinmis-kullanici-id", role: "donor" }));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual(unauthorized);
  });
});
