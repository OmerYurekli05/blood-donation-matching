import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma.ts";
import { closeExpiredRequests, startExpirationJob } from "../src/services/expiration.ts";
import { DEMO_REQUESTER_EMAIL } from "../src/config/demo.ts";

describe("Süresi dolan talepleri kapatma (B17): closeExpiredRequests", () => {
  let demoRequesterId: string;
  let testDonorId: string;
  const createdRequestIds: string[] = [];

  beforeAll(async () => {
    // Demo talep eden kullanıcısını hazırla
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

    // Test bağışçısı oluştur
    const donorUser = await prisma.user.create({
      data: {
        name: "B17 Test Bağışçısı",
        email: `b17-donor-${Date.now()}@expiration.test`,
        passwordHash: "test",
        role: "donor",
        donor: {
          create: {
            bloodType: "A_POS",
            latitude: 37.0,
            longitude: 35.3,
            isAvailable: true,
          },
        },
      },
    });
    testDonorId = donorUser.id;
  });

  afterAll(async () => {
    if (createdRequestIds.length > 0) {
      await prisma.bloodRequest.deleteMany({
        where: { id: { in: createdRequestIds } },
      });
    }
    await prisma.user.deleteMany({
      where: { email: { endsWith: "@expiration.test" } },
    });
    await prisma.$disconnect();
  });

  it("süresi dolmamış açık talepleri ve ilişkili eşleşmeleri etkilemez", async () => {
    const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const req = await prisma.bloodRequest.create({
      data: {
        requesterId: demoRequesterId,
        patientBloodType: "A_POS",
        unitsNeeded: 1,
        hospitalName: "Gelecek Talep Hastanesi",
        latitude: 37.0,
        longitude: 35.3,
        urgency: "normal",
        status: "open",
        expiresAt: futureDate,
        matches: {
          create: {
            donorId: testDonorId,
            rank: 1,
            distanceKm: 5.0,
            distanceSource: "haversine",
            status: "pending",
          },
        },
      },
    });
    createdRequestIds.push(req.id);

    const result = await closeExpiredRequests();
    expect(result.closedRequestsCount).toBe(0);

    const check = await prisma.bloodRequest.findUniqueOrThrow({
      where: { id: req.id },
      include: { matches: true },
    });
    expect(check.status).toBe("open");
    expect(check.matches[0].status).toBe("pending");
  });

  it("süresi dolmuş açık talepleri kapatır ve pending/notified eşleşmeleri expired yapar", async () => {
    const pastDate = new Date(Date.now() - 60 * 1000); // 1 dakika önce süresi dolmuş
    const req = await prisma.bloodRequest.create({
      data: {
        requesterId: demoRequesterId,
        patientBloodType: "A_POS",
        unitsNeeded: 1,
        hospitalName: "Süresi Dolan Hastane",
        latitude: 37.0,
        longitude: 35.3,
        urgency: "critical",
        status: "open",
        expiresAt: pastDate,
        matches: {
          create: [
            {
              donorId: testDonorId,
              rank: 1,
              distanceKm: 2.0,
              distanceSource: "haversine",
              status: "notified",
              notifiedAt: new Date(Date.now() - 120 * 1000),
            },
          ],
        },
      },
    });
    createdRequestIds.push(req.id);

    const result = await closeExpiredRequests();
    expect(result.closedRequestsCount).toBeGreaterThanOrEqual(1);

    const updated = await prisma.bloodRequest.findUniqueOrThrow({
      where: { id: req.id },
      include: { matches: true },
    });
    expect(updated.status).toBe("expired");
    expect(updated.matches[0].status).toBe("expired");
  });

  it("zaten fulfilled veya cancelled olan taleplere dokunmaz", async () => {
    const pastDate = new Date(Date.now() - 3600 * 1000);
    const reqCancelled = await prisma.bloodRequest.create({
      data: {
        requesterId: demoRequesterId,
        patientBloodType: "A_POS",
        unitsNeeded: 1,
        hospitalName: "İptal Edilen Hastane",
        latitude: 37.0,
        longitude: 35.3,
        urgency: "normal",
        status: "cancelled",
        expiresAt: pastDate,
      },
    });
    createdRequestIds.push(reqCancelled.id);

    await closeExpiredRequests();

    const check = await prisma.bloodRequest.findUniqueOrThrow({
      where: { id: reqCancelled.id },
    });
    expect(check.status).toBe("cancelled");
  });

  it("startExpirationJob zamanlayıcı başlatır ve stop() ile durdurulabilir", () => {
    const job = startExpirationJob(10000);
    expect(typeof job.stop).toBe("function");
    job.stop();
  });
});
