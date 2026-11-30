import { Prisma } from "../generated/prisma/client.ts";
import { prisma } from "../lib/prisma.ts";
import { getDonorResponseRates } from "./matching-history.ts";
import { findRequestsForDonor } from "./matching/rematch.ts";
import { calculateScore } from "./matching/scoring.ts";
import { notifyNewMatch } from "./notification.ts";

export async function matchDonorToOpenRequests(donorId: string): Promise<void> {
  try {
    const donor = await prisma.donor.findUnique({ where: { userId: donorId } });
    if (!donor?.isAvailable) {
      return;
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
      return;
    }
    const responseRate = (await getDonorResponseRates([donorId])).get(donorId);

    for (const { requestId } of candidates) {
      try {
        const matchId = await prisma.$transaction(async (tx) => {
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
        if (matchId) {
          await notifyNewMatch(requestId, matchId);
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
}
