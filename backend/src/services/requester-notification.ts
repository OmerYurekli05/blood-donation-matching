import nodemailer, { type Transporter } from "nodemailer";
import { env } from "../config/env.ts";
import { prisma } from "../lib/prisma.ts";
import {
  getTransporter,
  logEmailInLogMode,
  renderDonorAcceptedEmail,
  renderNoMatchEmail,
  renderRequestFulfilledEmail,
  resolveSenderAddress,
  type RenderedEmail,
} from "./email.ts";

async function sendAndRecordRequesterEmail(options: {
  requesterId: string;
  requesterEmail: string;
  matchId: string | null;
  rendered: RenderedEmail;
  customTransporter?: Transporter;
  contextLabel: string;
}): Promise<void> {
  const from = resolveSenderAddress();

  try {
    const transporter = options.customTransporter || (await getTransporter());
    const info = await transporter.sendMail({
      from,
      to: options.requesterEmail,
      subject: options.rendered.subject,
      text: options.rendered.text,
      html: options.rendered.html,
    });
    logEmailInLogMode(options.requesterEmail, options.rendered.subject);

    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl && env.NODE_ENV === "development") {
      console.log(`[E-posta Önizleme] ${options.requesterEmail}: ${previewUrl}`);
    }

    await prisma.notification.create({
      data: {
        userId: options.requesterId,
        matchId: options.matchId,
        channel: "email",
        status: "sent",
      },
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error
        ? error.message
        : typeof error === "string"
          ? error
          : "Bilinmeyen e-posta gönderim hatası";

    console.error(`[Talep Eden Bildirim Hatası] ${options.contextLabel}:`, error);

    try {
      await prisma.notification.create({
        data: {
          userId: options.requesterId,
          matchId: options.matchId,
          channel: "email",
          status: "failed",
          error: errorMessage.slice(0, 500),
        },
      });
    } catch (recordError) {
      console.error(
        `[Talep Eden Bildirim Hatası] Failed kaydı yazılamadı (${options.contextLabel}):`,
        recordError,
      );
    }
  }
}

/**
 * Bir bağışçı talebi kabul ettiğinde talep edene bağışçı bilgileriyle e-posta gönderir (N8).
 * Hiçbir durumda hata fırlatmaz.
 */
export async function notifyRequesterAccepted(
  matchId: string,
  customTransporter?: Transporter,
): Promise<void> {
  try {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        donor: {
          include: {
            user: { select: { name: true, phone: true } },
          },
        },
        request: {
          include: {
            requester: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    if (!match) {
      return;
    }

    const rendered = renderDonorAcceptedEmail({
      requesterName: match.request.requester.name,
      donorName: match.donor.user.name,
      donorBloodType: match.donor.bloodType,
      donorPhone: match.donor.user.phone,
      patientBloodType: match.request.patientBloodType,
      hospitalName: match.request.hospitalName,
      distanceKm: match.distanceKm,
      roadDistanceKm: match.roadDistanceKm,
      roadDurationMin: match.roadDurationMin,
    });

    await sendAndRecordRequesterEmail({
      requesterId: match.request.requester.id,
      requesterEmail: match.request.requester.email,
      matchId: match.id,
      rendered,
      customTransporter,
      contextLabel: `notifyRequesterAccepted(${matchId})`,
    });
  } catch (error) {
    console.error(`[Talep Eden Bildirim Hatası] notifyRequesterAccepted(${matchId}):`, error);
  }
}

/**
 * Talep oluşturulduğunda hiç uyumlu bağışçı bulunamazsa talep edene bilgilendirme e-postası gönderir (N8).
 * Hiçbir durumda hata fırlatmaz.
 */
export async function notifyRequesterNoMatch(
  requestId: string,
  customTransporter?: Transporter,
): Promise<void> {
  try {
    const request = await prisma.bloodRequest.findUnique({
      where: { id: requestId },
      include: {
        requester: { select: { id: true, name: true, email: true } },
      },
    });

    if (!request) {
      return;
    }

    const rendered = renderNoMatchEmail({
      requesterName: request.requester.name,
      patientBloodType: request.patientBloodType,
      unitsNeeded: request.unitsNeeded,
      hospitalName: request.hospitalName,
      searchRadiusKm: request.searchRadiusKm,
    });

    await sendAndRecordRequesterEmail({
      requesterId: request.requester.id,
      requesterEmail: request.requester.email,
      matchId: null,
      rendered,
      customTransporter,
      contextLabel: `notifyRequesterNoMatch(${requestId})`,
    });
  } catch (error) {
    console.error(`[Talep Eden Bildirim Hatası] notifyRequesterNoMatch(${requestId}):`, error);
  }
}

/**
 * Talep karşılandığında (fulfilled) talep edene özet e-posta gönderir (N8).
 * Hiçbir durumda hata fırlatmaz.
 */
export async function notifyRequesterFulfilled(
  requestId: string,
  customTransporter?: Transporter,
): Promise<void> {
  try {
    const request = await prisma.bloodRequest.findUnique({
      where: { id: requestId },
      include: {
        requester: { select: { id: true, name: true, email: true } },
        matches: {
          where: { status: "donated" },
          select: { id: true },
        },
      },
    });

    if (!request) {
      return;
    }

    const rendered = renderRequestFulfilledEmail({
      requesterName: request.requester.name,
      patientBloodType: request.patientBloodType,
      unitsNeeded: request.unitsNeeded,
      hospitalName: request.hospitalName,
      donatedCount: request.matches.length,
    });

    await sendAndRecordRequesterEmail({
      requesterId: request.requester.id,
      requesterEmail: request.requester.email,
      matchId: null,
      rendered,
      customTransporter,
      contextLabel: `notifyRequesterFulfilled(${requestId})`,
    });
  } catch (error) {
    console.error(`[Talep Eden Bildirim Hatası] notifyRequesterFulfilled(${requestId}):`, error);
  }
}
