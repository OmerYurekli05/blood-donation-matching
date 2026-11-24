import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type {
  AdminRequestDto,
  AdminStatsDto,
  AdminUserDto,
  ApiError,
  BloodType,
  PaginatedResponse,
  Role,
} from "@bdm/shared";
import { createApp } from "../src/app.ts";
import { prisma } from "../src/lib/prisma.ts";
import { buildStats, type StatCounts } from "../src/services/admin.ts";
import { signToken } from "../src/utils/jwt.ts";

// Admin paneli (B13). Testler yerel veritabanını kullanır; oluşturulan bütün kullanıcılar
// bu son ekle ayırt edilir ve sonunda silinir (talepler, eşleşmeler ve bildirimler cascade ile gider).
const EMAIL_SUFFIX = "@admin.test";
const email = (name: string) => `${name}-${Date.now()}${EMAIL_SUFFIX}`;

let server: Server;
let baseUrl: string;
const tokens = {} as Record<Role, string>;
let requesterId: string;

async function createUser(role: Role, name: string) {
  return prisma.user.create({
    data: { name, email: email(name), passwordHash: "test", role },
  });
}

async function createDonor(name: string, bloodType: BloodType, isAvailable: boolean) {
  return prisma.user.create({
    data: {
      name,
      email: email(name),
      passwordHash: "test",
      role: "donor",
      donor: { create: { bloodType, isAvailable, latitude: 37, longitude: 35.3 } },
    },
  });
}

async function createRequest(status: "open" | "cancelled" = "open") {
  return prisma.bloodRequest.create({
    data: {
      requesterId,
      patientBloodType: "A_POS",
      unitsNeeded: 1,
      hospitalName: "Admin Test Hastanesi",
      latitude: 37,
      longitude: 35.3,
      urgency: "normal",
      status,
      expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
    },
  });
}

function api(path: string, token?: string, init: RequestInit = {}) {
  return fetch(`${baseUrl}${path}`, {
    ...init,
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
}

async function getJson<T>(path: string, token = tokens.admin): Promise<T> {
  const res = await api(path, token);
  expect(res.status, path).toBe(200);
  return (await res.json()) as T;
}

beforeAll(async () => {
  const admin = await createUser("admin", "yonetici");
  const requester = await createUser("requester", "talep-eden");
  const donor = await createDonor("bagisci", "A_POS", true);
  requesterId = requester.id;

  tokens.admin = signToken(admin);
  tokens.requester = signToken(requester);
  tokens.donor = signToken(donor);

  server = createApp({ corsOrigin: "http://localhost:5173" }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}/api`;
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: EMAIL_SUFFIX } } });
  await prisma.$disconnect();
  server.close();
});

describe("Yetki: /api/admin uçları yalnızca admin içindir", () => {
  const endpoints: [method: string, path: string][] = [
    ["GET", "/admin/users"],
    ["GET", "/admin/requests"],
    ["GET", "/admin/stats"],
    ["DELETE", "/admin/requests/olmayan-id"],
  ];

  it.each(endpoints)("%s %s token yoksa 401", async (method, path) => {
    const res = await api(path, undefined, { method });
    expect(res.status).toBe(401);
    expect(((await res.json()) as ApiError).error.code).toBe("UNAUTHORIZED");
  });

  it.each(endpoints)("%s %s bağışçı ve talep eden için 403", async (method, path) => {
    for (const role of ["donor", "requester"] as const) {
      const res = await api(path, tokens[role], { method });
      expect(res.status, role).toBe(403);
      expect(((await res.json()) as ApiError).error.code).toBe("FORBIDDEN");
    }
  });
});

describe("GET /api/admin/users", () => {
  it("kullanıcıları sözleşmedeki biçimde döner, şifre özeti yok", async () => {
    const body = await getJson<PaginatedResponse<AdminUserDto>>("/admin/users?role=donor");

    const ours = body.items.find((u) => u.email.startsWith("bagisci-"));
    expect(ours).toEqual({
      id: expect.any(String),
      name: "bagisci",
      email: expect.stringContaining(EMAIL_SUFFIX),
      phone: null,
      role: "donor",
      createdAt: expect.any(String),
      donor: { bloodType: "A_POS", isAvailable: true },
    });
    expect(JSON.stringify(body)).not.toMatch(/password/i);
  });

  it("rol süzgeci yalnızca o roldeki kullanıcıları döner; bağışçı olmayanlarda donor null", async () => {
    const body = await getJson<PaginatedResponse<AdminUserDto>>("/admin/users?role=requester");
    expect(body.items.length).toBeGreaterThan(0);
    for (const user of body.items) {
      expect(user.role).toBe("requester");
      expect(user.donor).toBeNull();
    }
  });

  it("varsayılan olarak 1. sayfa ve 20 kayıt; en yeni kayıt en üstte", async () => {
    const body = await getJson<PaginatedResponse<AdminUserDto>>("/admin/users");
    expect(body.page).toBe(1);
    expect(body.items.length).toBeLessThanOrEqual(20);
    expect(body.pages).toBe(Math.ceil(body.total / 20));

    const dates = body.items.map((u) => Date.parse(u.createdAt));
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
  });

  it("sayfalar birbirini tekrar etmez ve toplamla tutarlıdır", async () => {
    const first = await getJson<PaginatedResponse<AdminUserDto>>("/admin/users?page=1&limit=2");
    const second = await getJson<PaginatedResponse<AdminUserDto>>("/admin/users?page=2&limit=2");

    expect(first.items).toHaveLength(2);
    expect(first.pages).toBe(Math.ceil(first.total / 2));
    expect(second.page).toBe(2);
    const firstIds = first.items.map((u) => u.id);
    for (const user of second.items) {
      expect(firstIds).not.toContain(user.id);
    }
  });

  it("son sayfadan sonrası boş liste döner (hata değil)", async () => {
    const body = await getJson<PaginatedResponse<AdminUserDto>>("/admin/users?page=100000");
    expect(body.items).toEqual([]);
    expect(body.page).toBe(100000);
  });

  it.each([
    ["limit=51", "limit"],
    ["page=0", "page"],
    ["page=abc", "page"],
    ["role=hacker", "role"],
  ])("hatalı sorguda (%s) 400 VALIDATION_ERROR döner", async (search, path) => {
    const res = await api(`/admin/users?${search}`, tokens.admin);
    expect(res.status).toBe(400);
    const { error } = (await res.json()) as ApiError;
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(error.details?.map((d) => d.path)).toEqual([path]);
  });

  it("bilinmeyen sorgu parametresini kabul etmez", async () => {
    const res = await api("/admin/users?sort=email", tokens.admin);
    expect(res.status).toBe(400);
  });
});

describe("GET /api/admin/requests", () => {
  it("talepleri talep edenin bilgisi ve eşleşme sayısıyla döner; durum süzgeci çalışır", async () => {
    const request = await createRequest("cancelled");
    const donor = await createDonor("eslesen", "O_NEG", true);
    await prisma.match.create({
      data: {
        requestId: request.id,
        donorId: donor.id,
        rank: 1,
        distanceKm: 3,
        distanceSource: "haversine",
      },
    });

    const body = await getJson<PaginatedResponse<AdminRequestDto>>(
      "/admin/requests?status=cancelled&limit=50",
    );
    for (const item of body.items) {
      expect(item.status).toBe("cancelled");
    }
    const ours = body.items.find((r) => r.id === request.id);
    expect(ours).toMatchObject({
      hospitalName: "Admin Test Hastanesi",
      status: "cancelled",
      matchCount: 1,
      requester: { id: requesterId, name: "talep-eden", email: expect.any(String) },
    });
  });

  it("hatalı durum süzgecinde 400 döner", async () => {
    const res = await api("/admin/requests?status=silindi", tokens.admin);
    expect(res.status).toBe(400);
  });
});

describe("DELETE /api/admin/requests/:id", () => {
  it("talebi ve eşleşmelerini siler, 204 döner; ikinci silmede 404", async () => {
    const request = await createRequest();
    const donor = await createDonor("silinecek-eslesme", "O_NEG", true);
    await prisma.match.create({
      data: {
        requestId: request.id,
        donorId: donor.id,
        rank: 1,
        distanceKm: 1,
        distanceSource: "haversine",
      },
    });

    const res = await api(`/admin/requests/${request.id}`, tokens.admin, { method: "DELETE" });
    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
    expect(await prisma.bloodRequest.findUnique({ where: { id: request.id } })).toBeNull();
    expect(await prisma.match.count({ where: { requestId: request.id } })).toBe(0);

    const again = await api(`/admin/requests/${request.id}`, tokens.admin, { method: "DELETE" });
    expect(again.status).toBe(404);
    expect(await again.json()).toEqual({
      error: { code: "NOT_FOUND", message: "Talep bulunamadı." },
    });
  });
});

describe("İstatistik hesabı: buildStats (veritabanı olmadan)", () => {
  const emptyCounts: StatCounts = {
    usersByRole: {},
    donorsByBloodType: {},
    availableDonors: 0,
    requestsByStatus: {},
    matchesByStatus: {},
    notifiedMatches: 0,
    emailsSent: 0,
    emailsFailed: 0,
    matchCount: 0,
    matchDistanceSumKm: 0,
  };

  it("veri yokken bütün sayımlar 0, oranlar ve ortalama null", () => {
    const stats = buildStats(emptyCounts);
    expect(stats.usersByRole).toEqual({ donor: 0, requester: 0, admin: 0 });
    expect(Object.values(stats.donorsByBloodType)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(stats.requestsByStatus).toEqual({ open: 0, fulfilled: 0, cancelled: 0, expired: 0 });
    expect(stats.acceptanceRate).toBeNull();
    expect(stats.emailSuccessRate).toBeNull();
    expect(stats.averageMatchDistanceKm).toBeNull();
  });

  it("kabul oranı = (kabul + bağış yaptı) / bildirimi gitmiş eşleşmeler", () => {
    const stats = buildStats({
      ...emptyCounts,
      matchesByStatus: { accepted: 2, donated: 1, declined: 3, pending: 4 },
      notifiedMatches: 6,
    });
    expect(stats.acceptanceRate).toBe(0.5);
    expect(stats.matchesByStatus).toEqual({
      pending: 4,
      notified: 0,
      accepted: 2,
      declined: 3,
      expired: 0,
      donated: 1,
    });
  });

  it("e-posta başarısı = gönderilen / (gönderilen + başarısız)", () => {
    expect(buildStats({ ...emptyCounts, emailsSent: 3, emailsFailed: 1 }).emailSuccessRate).toBe(
      0.75,
    );
  });

  it("ortalama mesafe 1 basamağa yuvarlanır", () => {
    const stats = buildStats({ ...emptyCounts, matchCount: 3, matchDistanceSumKm: 10 });
    expect(stats.averageMatchDistanceKm).toBe(3.3);
  });
});

describe("GET /api/admin/stats", () => {
  it("bilinen veri eklenince sayımlar tam o kadar artar", async () => {
    const before = await getJson<AdminStatsDto>("/admin/stats");

    // 3 bağışçı (2 müsait), 1 açık talep, 3 eşleşme (kabul, ret, bekliyor), 3 e-posta (2 gönderildi, 1 başarısız)
    const oNeg = await createDonor("stat-oneg", "O_NEG", true);
    const oNegBusy = await createDonor("stat-oneg-mesgul", "O_NEG", false);
    const aPos = await createDonor("stat-apos", "A_POS", true);
    const request = await createRequest();
    const notifiedAt = new Date();
    const matchData = [
      { donorId: oNeg.id, status: "accepted", distanceKm: 2, notifiedAt },
      { donorId: oNegBusy.id, status: "declined", distanceKm: 4, notifiedAt },
      { donorId: aPos.id, status: "pending", distanceKm: 9, notifiedAt: null },
    ] as const;
    for (const [index, m] of matchData.entries()) {
      const match = await prisma.match.create({
        data: { ...m, requestId: request.id, rank: index + 1, distanceSource: "haversine" },
      });
      if (m.notifiedAt) {
        await prisma.notification.create({
          data: { userId: m.donorId, matchId: match.id, channel: "email", status: "sent" },
        });
      }
    }
    await prisma.notification.create({
      data: { userId: aPos.id, channel: "email", status: "failed", error: "test" },
    });

    const after = await getJson<AdminStatsDto>("/admin/stats");
    const diff = (a: Record<string, number>, b: Record<string, number>) =>
      Object.fromEntries(Object.keys(a).map((key) => [key, a[key] - b[key]]));

    expect(diff(after.usersByRole, before.usersByRole)).toEqual({
      donor: 3,
      requester: 0,
      admin: 0,
    });
    expect(diff(after.donorsByBloodType, before.donorsByBloodType)).toMatchObject({
      O_NEG: 2,
      A_POS: 1,
      B_POS: 0,
    });
    expect(after.availableDonors - before.availableDonors).toBe(2);
    expect(diff(after.requestsByStatus, before.requestsByStatus)).toEqual({
      open: 1,
      fulfilled: 0,
      cancelled: 0,
      expired: 0,
    });
    expect(diff(after.matchesByStatus, before.matchesByStatus)).toEqual({
      pending: 1,
      notified: 0,
      accepted: 1,
      declined: 1,
      expired: 0,
      donated: 0,
    });
    for (const rate of [after.acceptanceRate, after.emailSuccessRate]) {
      expect(rate).toBeGreaterThanOrEqual(0);
      expect(rate).toBeLessThanOrEqual(1);
    }
    expect(after.averageMatchDistanceKm).toBeGreaterThan(0);
  });
});
