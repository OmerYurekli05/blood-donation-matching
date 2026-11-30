import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Transporter } from "nodemailer";
import { prisma } from "../src/lib/prisma.ts";
import { getTransporter } from "../src/services/email.ts";
import { respondToMatch } from "../src/services/match-response.ts";
import {
  notifyRequesterAccepted,
  notifyRequesterFulfilled,
  notifyRequesterNoMatch,
} from "../src/services/requester-notification.ts";

const mockSendMail = vi.fn();

vi.mock("../src/services/email.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/services/email.ts")>();
  return {
    ...actual,
    getTransporter: vi.fn(async () => ({ sendMail: mockSendMail }) as unknown as Transporter),
  };
});

const EMAIL_SUFFIX = `-${Date.now()}@requester-notif.test`;
const testEmail = (key: string) => `${key}${EMAIL_SUFFIX}`;

let requesterId: string;
let donorId: string;
const createdRequestIds: string[] = [];

beforeEach(() => {
  mockSendMail.mockReset();
  mockSendMail.mockResolvedValue({
    messageId: "<req-notif-test@kanbagisi.local>",
    accepted: [testEmail("requester")],
    rejected: [],
  });
  vi.mocked(getTransporter).mockClear();
});

beforeAll(async () => {
  const requester = await prisma.user.create({
    data: {
      name: "Talep Eden Kullanıcı",
      email: testEmail("requester"),
      passwordHash: "test",
      role: "requester",
    },
  });
  requesterId = requester.id;

  const donor = await prisma.user.create({
    data: {
      name: "Gönüllü Bağışçı",
      email: testEmail("donor"),
      phone: "+905553334455",
      passwordHash: "test",
      role: "donor",
      donor: {
        create: {
          bloodType: "O_NEG",
          latitude: 37.05,
          longitude: 35.35,
          isAvailable: true,
        },
      },
    },
  });
  donorId = donor.id;
});

afterAll(async () => {
  if (createdRequestIds.length > 0) {
    await prisma.bloodRequest.deleteMany({ where: { id: { in: createdRequestIds } } });
  }
  await prisma.user.deleteMany({ where: { email: { endsWith: EMAIL_SUFFIX } } });
  await prisma.$disconnect();
});

async function createFixture(options?: {
  status?: "open" | "fulfilled";
  matchStatus?: "notified" | "accepted" | "donated";
}) {
  const request = await prisma.bloodRequest.create({
    data: {
      requesterId,
      patientBloodType: "A_POS",
      unitsNeeded: 2,
      hospitalName: "Balcalı Hastanesi",
      latitude: 37.06,
      longitude: 35.36,
      urgency: "critical",
      status: options?.status ?? "open",
      searchRadiusKm: 50,
      expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
    },
  });
  createdRequestIds.push(request.id);

  if (!options?.matchStatus) {
    return { request, match: null };
  }

  const match = await prisma.match.create({
    data: {
      requestId: request.id,
      donorId,
      rank: 1,
      distanceKm: 2.3,
      roadDistanceKm: 3.1,
      roadDurationMin: 8,
      distanceSource: "osrm",
      status: options.matchStatus,
      notifiedAt: new Date(),
    },
  });
  return { request, match };
}

describe("Talep Eden Bildirim Servisi (N8)", () => {
  it("notifyRequesterAccepted talep edene bağışçının telefonuyla e-posta gönderir ve notifications tablosuna sent yazar", async () => {
    const { match } = await createFixture({ matchStatus: "accepted" });

    await notifyRequesterAccepted(match!.id);

    expect(getTransporter).toHaveBeenCalledTimes(1);
    expect(mockSendMail).toHaveBeenCalledTimes(1);
    const mail = mockSendMail.mock.calls[0][0] as {
      to: string;
      subject: string;
      text: string;
      html: string;
    };
    expect(mail.to).toBe(testEmail("requester"));
    expect(mail.text).toContain("Gönüllü Bağışçı");
    expect(mail.text).toContain("0 Rh−");
    expect(mail.text).toContain("3.1 km (yaklaşık 8 dk)");
    expect(mail.text).toContain("+905553334455");
    expect(mail.html).toContain("+905553334455");

    const notifs = await prisma.notification.findMany({
      where: { userId: requesterId, matchId: match!.id },
    });
    expect(notifs).toHaveLength(1);
    expect(notifs[0]).toMatchObject({
      userId: requesterId,
      matchId: match!.id,
      channel: "email",
      status: "sent",
      error: null,
    });
  });

  it("notifyRequesterNoMatch Türk Kızılay önerisiyle e-posta gönderir, telefon içermez ve sent kaydeder", async () => {
    const { request } = await createFixture();

    await notifyRequesterNoMatch(request.id);

    expect(mockSendMail).toHaveBeenCalledTimes(1);
    const mail = mockSendMail.mock.calls[0][0] as { to: string; text: string; html: string };
    expect(mail.to).toBe(testEmail("requester"));
    expect(mail.text).toContain("50 km");
    expect(mail.text).toContain("Türk Kızılay");
    expect(mail.text).not.toContain("+905553334455");
    expect(mail.html).not.toContain("+905553334455");

    const notif = await prisma.notification.findFirst({
      where: { userId: requesterId, matchId: null, status: "sent" },
      orderBy: { sentAt: "desc" },
    });
    expect(notif).not.toBeNull();
    expect(notif?.channel).toBe("email");
  });

  it("notifyRequesterFulfilled özet e-posta gönderir, telefon içermez ve sent kaydeder", async () => {
    const { request } = await createFixture({ status: "fulfilled", matchStatus: "donated" });

    await notifyRequesterFulfilled(request.id);

    expect(mockSendMail).toHaveBeenCalledTimes(1);
    const mail = mockSendMail.mock.calls[0][0] as { to: string; text: string; html: string };
    expect(mail.to).toBe(testEmail("requester"));
    expect(mail.text).toContain("Balcalı Hastanesi");
    expect(mail.text).toContain("Tamamlanan Bağış: 1");
    expect(mail.text).not.toContain("+905553334455");
    expect(mail.html).not.toContain("+905553334455");
  });

  it("SMTP hatasında üç fonksiyon da hata fırlatmaz ve notifications tablosuna failed yazar", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockSendMail.mockRejectedValue(new Error("SMTP zaman aşımı"));

    const { request, match } = await createFixture({ matchStatus: "accepted" });

    await expect(notifyRequesterAccepted(match!.id)).resolves.toBeUndefined();
    await expect(notifyRequesterNoMatch(request.id)).resolves.toBeUndefined();
    await expect(notifyRequesterFulfilled(request.id)).resolves.toBeUndefined();

    const failedAccepted = await prisma.notification.findFirst({
      where: { userId: requesterId, matchId: match!.id, status: "failed" },
    });
    expect(failedAccepted?.error).toContain("SMTP zaman aşımı");

    const failedRequestNotifs = await prisma.notification.findMany({
      where: { userId: requesterId, matchId: null, status: "failed" },
    });
    expect(failedRequestNotifs.length).toBeGreaterThanOrEqual(2);

    consoleSpy.mockRestore();
  });

  it("respondToMatch accept sonrası talep edene e-posta gönderir, decline sonrası göndermez", async () => {
    const acceptFixture = await createFixture({ matchStatus: "notified" });
    await respondToMatch(acceptFixture.match!.id, "accept", { donorId });
    expect(mockSendMail).toHaveBeenCalledTimes(1);
    expect((mockSendMail.mock.calls[0][0] as { text: string }).text).toContain("+905553334455");

    mockSendMail.mockClear();
    const declineFixture = await createFixture({ matchStatus: "notified" });
    await respondToMatch(declineFixture.match!.id, "decline", { donorId });
    expect(mockSendMail).not.toHaveBeenCalled();
  });

  it("olmayan kayıtlar için sessizce döner ve hata fırlatmaz", async () => {
    await expect(notifyRequesterAccepted("olmayan-match")).resolves.toBeUndefined();
    await expect(notifyRequesterNoMatch("olmayan-request")).resolves.toBeUndefined();
    await expect(notifyRequesterFulfilled("olmayan-request")).resolves.toBeUndefined();
    expect(mockSendMail).not.toHaveBeenCalled();
  });
});
