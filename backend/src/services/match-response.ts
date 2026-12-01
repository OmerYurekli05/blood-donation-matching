import type { MatchResponseAnswer, RespondMatchResponse } from "@bdm/shared";
import { prisma } from "../lib/prisma.ts";
import { HttpError } from "../utils/http-error.ts";
import { notifyRequesterAccepted } from "./requester-notification.ts";

export const MATCH_ALREADY_RESPONDED_MESSAGE = "Bu talebe zaten yanıt verdiniz.";
export const MATCH_EXPIRED_MESSAGE = "Bu talep artık geçerli değil.";

export interface RespondToMatchOptions {
  donorId?: string;
}

export interface MatchResponsePreview {
  matchId: string;
  hospitalName: string;
}

/**
 * İmzalı e-posta yanıt bağlantısı açıldığında eşleşmenin yanıtlanabilir olduğunu
 * veritabanında hiçbir değişiklik yapmadan kontrol eder (GET /api/matches/respond).
 */
export async function getMatchResponsePreview(matchId: string): Promise<MatchResponsePreview> {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: { request: true },
  });

  if (!match) {
    throw new HttpError(404, "NOT_FOUND", "Eşleşme bulunamadı.");
  }

  if (match.status === "accepted" || match.status === "declined" || match.status === "donated") {
    throw new HttpError(409, "INVALID_STATUS", MATCH_ALREADY_RESPONDED_MESSAGE);
  }

  const now = new Date();
  if (
    match.request.status !== "open" ||
    match.request.expiresAt <= now ||
    match.status === "expired"
  ) {
    throw new HttpError(409, "INVALID_STATUS", MATCH_EXPIRED_MESSAGE);
  }

  if (match.status !== "notified") {
    throw new HttpError(409, "INVALID_STATUS", MATCH_ALREADY_RESPONDED_MESSAGE);
  }

  return {
    matchId: match.id,
    hospitalName: match.request.hospitalName,
  };
}

/**
 * Bağışçının eşleşmeye kabul veya ret yanıtını işler (N4+N5).
 *
 * Kurallar:
 * - Eşleşme yoksa ya da options.donorId verilmiş ve eşleşme başka bağışçıya aitse 404 NOT_FOUND.
 * - Eşleşme daha önce yanıtlandıysa (accepted, declined, donated) 409 INVALID_STATUS.
 * - Talep open değilse, expiresAt geçmişse ya da eşleşme expired ise 409 INVALID_STATUS.
 * - Yalnızca "notified" durumdaki eşleşme yanıtlanabilir.
 * - Kabul sayısı unitsNeeded'a ulaşsa da talep burada kapatılmaz (bağış yapılınca M8 kapatır).
 */
export async function respondToMatch(
  matchId: string,
  answer: MatchResponseAnswer,
  options?: RespondToMatchOptions,
): Promise<RespondMatchResponse> {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: { request: true },
  });

  if (!match || (options?.donorId && match.donorId !== options.donorId)) {
    throw new HttpError(404, "NOT_FOUND", "Eşleşme bulunamadı.");
  }

  if (match.status === "accepted" || match.status === "declined" || match.status === "donated") {
    throw new HttpError(409, "INVALID_STATUS", MATCH_ALREADY_RESPONDED_MESSAGE);
  }

  const now = new Date();
  if (
    match.request.status !== "open" ||
    match.request.expiresAt <= now ||
    match.status === "expired"
  ) {
    throw new HttpError(409, "INVALID_STATUS", MATCH_EXPIRED_MESSAGE);
  }

  if (match.status !== "notified") {
    throw new HttpError(409, "INVALID_STATUS", MATCH_ALREADY_RESPONDED_MESSAGE);
  }

  const nextStatus = answer === "accept" ? "accepted" : "declined";

  // Eşzamanlı çift tıklamada durumun yalnızca notified iken güncellenmesini garanti et.
  const updated = await prisma.match.updateMany({
    where: { id: match.id, status: "notified" },
    data: { status: nextStatus, respondedAt: now },
  });
  if (updated.count === 0) {
    throw new HttpError(409, "INVALID_STATUS", MATCH_ALREADY_RESPONDED_MESSAGE);
  }

  if (nextStatus === "accepted") {
    await notifyRequesterAccepted(match.id);
  }

  return {
    match: {
      id: match.id,
      status: nextStatus,
      respondedAt: now.toISOString(),
    },
    request: {
      id: match.request.id,
      hospitalName: match.request.hospitalName,
      patientBloodType: match.request.patientBloodType,
      unitsNeeded: match.request.unitsNeeded,
      urgency: match.request.urgency,
      status: match.request.status,
      expiresAt: match.request.expiresAt.toISOString(),
    },
  };
}
