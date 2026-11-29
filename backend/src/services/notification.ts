import type { Transporter } from "nodemailer";
import { env } from "../config/env.ts";
import { prisma } from "../lib/prisma.ts";
import { signMatchResponseToken } from "../utils/match-token.ts";
import { getTransporter, sendEmergencyRequestEmail, type EmergencyEmailPayload } from "./email.ts";
import { calculateTargetDonorCount } from "./matching/index.ts";

/**
 * Acil kan talebi oluşturulduğunda en iyi K = 3 × unitsNeeded eşleşen bağışçıya
 * paralel e-posta bildirimi gönderir ve bildirim durumlarını veritabanına kaydeder (N3).
 *
 * Kurallar (docs/API.md, CLAUDE.md):
 * - K = calculateTargetDonorCount(request.unitsNeeded)
 * - rank sırasına göre ilk K eşleşme seçilir.
 * - E-posta gönderimleri Promise.allSettled ile paralel yapılır.
 * - Paralel çağrıların ayrı Ethereal hesapları açmasını önlemek için getTransporter bir kez çağrılır.
 * - Eşleşmeler "pending" (bildirim bekliyor) olarak doğar (B15).
 * - Başarılı gönderim: notifications tablosuna status: "sent", matches.status = "notified", notifiedAt = now.
 * - Başarısız gönderim: notifications tablosuna status: "failed", error mesajı; eşleşme "pending" kalır,
 *   notifiedAt boş kalır.
 * - Bu fonksiyon HİÇBİR DURUMDA hata fırlatmaz (hata loglanır ve sessizce dönülür).
 */
export async function notifyMatchedDonors(
  requestId: string,
  customTransporter?: Transporter,
): Promise<void> {
  await notifyRequestMatches(requestId, customTransporter);
}

export async function notifyNewMatch(requestId: string, matchId: string): Promise<void> {
  await notifyRequestMatches(requestId, undefined, matchId);
}

async function notifyRequestMatches(
  requestId: string,
  customTransporter?: Transporter,
  matchId?: string,
): Promise<void> {
  try {
    await prisma.$transaction(
      async (tx) => {
        // İlk bildirimler ve sonradan eklenen eşleşmeler aynı kotayı paylaşır.
        await tx.$queryRaw`SELECT id FROM blood_requests WHERE id = ${requestId} FOR UPDATE`;
        const request = await tx.bloodRequest.findUnique({
          where: { id: requestId },
          include: {
            matches: {
              where: { status: "pending", ...(matchId ? { id: matchId } : {}) },
              orderBy: { rank: "asc" },
              include: {
                donor: {
                  include: {
                    user: {
                      select: { name: true, email: true },
                    },
                  },
                },
              },
            },
          },
        });

        if (
          !request ||
          request.status !== "open" ||
          request.expiresAt <= new Date() ||
          request.matches.length === 0
        ) {
          return;
        }

        const targetCount = calculateTargetDonorCount(request.unitsNeeded);
        const notifiedCount = await tx.match.count({
          where: { requestId, notifiedAt: { not: null } },
        });
        const matchesToNotify = request.matches.slice(0, Math.max(0, targetCount - notifiedCount));

        if (matchesToNotify.length === 0) {
          return;
        }

        const transporter = customTransporter || (await getTransporter());
        const responseBaseUrl = (env.API_URL ?? env.APP_URL).replace(/\/$/, "");

        const results = await Promise.allSettled(
          matchesToNotify.map(async (match) => {
            const responseToken = signMatchResponseToken(match.id, request.expiresAt);
            const encodedToken = encodeURIComponent(responseToken);
            const payload: EmergencyEmailPayload = {
              to: match.donor.user.email,
              donorName: match.donor.user.name,
              patientBloodType: request.patientBloodType,
              unitsNeeded: request.unitsNeeded,
              hospitalName: request.hospitalName,
              urgency: request.urgency,
              distanceKm: match.roadDistanceKm ?? match.distanceKm,
              requestId: request.id,
              acceptUrl: `${responseBaseUrl}/api/matches/respond?token=${encodedToken}&answer=accept`,
              declineUrl: `${responseBaseUrl}/api/matches/respond?token=${encodedToken}&answer=decline`,
            };
            return sendEmergencyRequestEmail(payload, transporter);
          }),
        );

        await Promise.all(
          results.map(async (result, index) => {
            const match = matchesToNotify[index];
            if (result.status === "fulfilled") {
              const sendResult = result.value;
              if (sendResult.previewUrl && process.env.NODE_ENV !== "production") {
                console.log(
                  `[E-posta Önizleme] ${match.donor.user.email}: ${sendResult.previewUrl}`,
                );
              }

              await tx.notification.create({
                data: {
                  userId: match.donorId,
                  matchId: match.id,
                  channel: "email",
                  status: "sent",
                },
              });

              await tx.match.update({
                where: { id: match.id },
                data: { status: "notified", notifiedAt: new Date() },
              });
            } else {
              const reason = result.reason;
              const errorMessage =
                reason instanceof Error
                  ? reason.message
                  : typeof reason === "string"
                    ? reason
                    : "Bilinmeyen e-posta gönderim hatası";

              await tx.notification.create({
                data: {
                  userId: match.donorId,
                  matchId: match.id,
                  channel: "email",
                  status: "failed",
                  error: errorMessage.slice(0, 500),
                },
              });
            }
          }),
        );
      },
      { timeout: 60_000 },
    );
  } catch (error) {
    console.error(
      `[Bildirim Hatası] Talep (${requestId}) için eşleşen bağışçılara bildirim gönderilemedi:`,
      error,
    );
  }
}
