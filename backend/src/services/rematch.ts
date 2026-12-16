import { Prisma } from "../generated/prisma/client.ts";
import { prisma } from "../lib/prisma.ts";
import { getDonorResponseRates } from "./matching-history.ts";
import { findRequestsForDonor } from "./matching/rematch.ts";
import { calculateScore } from "./matching/scoring.ts";
import { notifyNewMatch } from "./notification.ts";

interface CreatedMatch {
  requestId: string;
  matchId: string;
}

// Arka planda çalışan bildirim görevleri; testlerin tüm bildirimlerin bitmesini bekleyebilmesi için tutulur.
const pendingNotifications = new Set<Promise<void>>();

/**
 * Arka planda başlatılan bildirimlerin tamamlanmasını bekler.
 * Testlerde bildirim ve veritabanı doğrulamalarından önce yarış durumunu önlemek için kullanılır.
 */
export async function waitForPendingNotifications(): Promise<void> {
  while (pendingNotifications.size > 0) {
    await Promise.allSettled([...pendingNotifications]);
  }
}

async function createMatchForRequest(
  requestId: string,
  donorId: string,
  responseRate: number | undefined,
): Promise<string | undefined> {
  return prisma.$transaction(async (tx) => {
    // Aynı talebe eşzamanlı eklemeler rank güncellemelerini sırayla yapar.
    await tx.$queryRaw`SELECT id FROM blood_requests WHERE id = ${requestId} FOR UPDATE`;
    const request = await tx.bloodRequest.findFirst({
      where: { id: requestId, status: "open", expiresAt: { gt: new Date() } },
    });
    if (!request) {
      return;
    }
    const currentDonor = await tx.donor.findUnique({ where: { userId: donorId } });
    if (!currentDonor) {
      return;
    }
    const [candidate] = findRequestsForDonor(currentDonor, [request]);
    if (!candidate) {
      return;
    }
    const distance = candidate.distanceKm;
    const match = await tx.match.create({
      data: {
        requestId,
        donorId,
        rank: 0,
        distanceKm: distance,
        distanceSource: "haversine",
        score: calculateScore({
          distanceKm: distance,
          maxRadiusKm: request.searchRadiusKm,
          exactMatch: currentDonor.bloodType === request.patientBloodType,
          responseRate,
        }),
      },
    });
    const matches = await tx.match.findMany({
      where: { requestId },
      select: { id: true, rank: true, score: true, distanceKm: true, roadDistanceKm: true },
      orderBy: [{ rank: "asc" }, { id: "asc" }],
    });
    matches.sort(
      (a, b) =>
        (b.score ?? -1) - (a.score ?? -1) ||
        (a.roadDistanceKm ?? a.distanceKm) - (b.roadDistanceKm ?? b.distanceKm),
    );
    for (const [index, ranked] of matches.entries()) {
      if (ranked.rank !== index + 1) {
        await tx.match.update({ where: { id: ranked.id }, data: { rank: index + 1 } });
      }
    }
    return match.id;
  });
}

async function createMatchesForDonor(donorId: string): Promise<CreatedMatch[]> {
  const createdMatches: CreatedMatch[] = [];
  try {
    const donor = await prisma.donor.findUnique({ where: { userId: donorId } });
    if (!donor?.isAvailable) {
      return createdMatches;
    }
    const now = new Date();
    const requests = await prisma.bloodRequest.findMany({
      where: {
        status: "open",
        expiresAt: { gt: now },
        matches: { none: { donorId } },
      },
      select: {
        id: true,
        patientBloodType: true,
        latitude: true,
        longitude: true,
        searchRadiusKm: true,
      },
    });
    const candidates = findRequestsForDonor(donor, requests, now);
    if (candidates.length === 0) {
      return createdMatches;
    }
    const responseRate = (await getDonorResponseRates([donorId])).get(donorId);

    for (const { requestId } of candidates) {
      try {
        const matchId = await createMatchForRequest(requestId, donorId, responseRate);
        if (matchId) {
          createdMatches.push({ requestId, matchId });
        }
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")) {
          console.error(`[M7] Talep (${requestId}) için eşleştirme yapılamadı:`, error);
        }
      }
    }
  } catch (error) {
    console.error(`[M7] Bağışçı (${donorId}) için açık talepler eşleştirilemedi:`, error);
  }
  return createdMatches;
}

async function notifyMatchSafely({ requestId, matchId }: CreatedMatch): Promise<void> {
  try {
    await notifyNewMatch(requestId, matchId);
  } catch (error) {
    console.error(`[M7] Talep (${requestId}) için arka plan bildirimi gönderilemedi:`, error);
  }
}

function enqueueNotification(match: CreatedMatch): void {
  const task: Promise<void> = notifyMatchSafely(match).finally(() => {
    pendingNotifications.delete(task);
  });
  pendingNotifications.add(task);
}

/**
 * Bağışçıyı açık taleplerle eşleştirir ve e-posta bildirimlerinin tamamlanmasını bekler.
 */
export async function matchDonorToOpenRequests(donorId: string): Promise<void> {
  const createdMatches = await createMatchesForDonor(donorId);
  for (const match of createdMatches) {
    await notifyMatchSafely(match);
  }
}

/**
 * Eşleşmeleri hemen veritabanına yazar; e-posta bildirimlerini ise HTTP isteğini
 * bekletmemek için arka planda başlatır.
 */
export async function startDonorRematch(donorId: string): Promise<void> {
  const createdMatches = await createMatchesForDonor(donorId);
  for (const match of createdMatches) {
    enqueueNotification(match);
  }
}
