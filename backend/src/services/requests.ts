import type {
  BloodRequestDto,
  CreateRequestInput,
  MatchDto,
  MatchesResponse,
  RouteResponse,
} from "@bdm/shared";
import { prisma } from "../lib/prisma.ts";
import {
  applyRoadDistances,
  findMatches,
  getCompatibleDonorTypes,
  getRoadDistances,
  getRoute,
  OSRM_CANDIDATE_LIMIT,
} from "./matching/index.ts";
import type { BloodRequest } from "../generated/prisma/client.ts";
import { DEMO_REQUESTER_EMAIL } from "../config/demo.ts";
import { env } from "../config/env.ts";
import { HttpError } from "../utils/http-error.ts";
import { notifyMatchedDonors } from "./notification.ts";
import { notifyRequesterFulfilled, notifyRequesterNoMatch } from "./requester-notification.ts";
import { getDonorResponseRates } from "./matching-history.ts";
import { maskLocation } from "./privacy.ts";

// Talep, oluşturulduktan 48 saat sonra süresi dolmuş sayılır (docs/API.md).
const REQUEST_TTL_MS = 48 * 60 * 60 * 1000;

// Talep eden başına saatlik talep sınırı (B16).
export const MAX_REQUESTS_PER_HOUR = 5;
export const REQUEST_RATE_WINDOW_MS = 60 * 60 * 1000;

// Eşleşme sayısı her yanıtta matches tablosundan sayılır.
const withMatchCount = { _count: { select: { matches: true } } } as const;

export function toBloodRequestDto(
  request: BloodRequest & { _count: { matches: number } },
): BloodRequestDto {
  return {
    id: request.id,
    patientBloodType: request.patientBloodType,
    unitsNeeded: request.unitsNeeded,
    hospitalName: request.hospitalName,
    latitude: request.latitude,
    longitude: request.longitude,
    urgency: request.urgency,
    status: request.status,
    searchRadiusKm: request.searchRadiusKm,
    matchCount: request._count.matches,
    createdAt: request.createdAt.toISOString(),
    expiresAt: request.expiresAt.toISOString(),
  };
}

// Oturum açılmamışsa veya testlerde geriye dönük uyumluluk için demo hesabı kullanılır.
async function getDemoRequesterId(): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { email: DEMO_REQUESTER_EMAIL },
    select: { id: true },
  });
  if (!user) {
    throw new Error(
      `Demo talep eden hesabı (${DEMO_REQUESTER_EMAIL}) bulunamadı. Önce "npm run db:seed" çalıştırın.`,
    );
  }
  return user.id;
}

// Talep oluşturma akışı (docs/API.md, POST /api/requests):
// 1. Müsait ve uyumlu bağışçılar veritabanından okunur ve findMatches çağrılır (veritabanı işleminin dışında).
// 2. İlk OSRM_CANDIDATE_LIMIT (5) adayın koordinatlarıyla OSRM'den yol mesafesi alınır (getRoadDistances)
//    ve ilk aday grubunun puanı yol mesafesine göre güncellenir. OSRM hata verse veya zaman aşımına
//    uğrasa da talep bozulmaz, Haversine mesafelerine dönülür.
// 3. Tek veritabanı işleminde talep ve eşleşmeler kaydedilir (sahiplik requesterId'ye yazılır, B10).
// 4. Eşleşen en iyi K bağışçıya e-posta bildirimi gönderilir (N3).
export async function createRequest(
  input: CreateRequestInput,
  requesterId?: string,
): Promise<BloodRequestDto> {
  const finalRequesterId = requesterId ?? (await getDemoRequesterId());
  const createdAt = new Date();

  // 0. İstek sınırı: son 1 saatte aynı talep eden en fazla MAX_REQUESTS_PER_HOUR talep açabilir (B16).
  const recentRequestCount = await prisma.bloodRequest.count({
    where: {
      requesterId: finalRequesterId,
      createdAt: { gte: new Date(createdAt.getTime() - REQUEST_RATE_WINDOW_MS) },
    },
  });
  if (recentRequestCount >= MAX_REQUESTS_PER_HOUR) {
    throw new HttpError(
      429,
      "RATE_LIMITED",
      "Çok fazla talep oluşturdunuz. Lütfen daha sonra tekrar deneyin.",
    );
  }

  // 1. Müsait ve uyumlu bağışçıları oku ve findMatches çağır (veritabanı işleminin dışında)
  const donors = await prisma.donor.findMany({
    where: {
      isAvailable: true,
      bloodType: { in: getCompatibleDonorTypes(input.patientBloodType) },
    },
    select: {
      userId: true,
      bloodType: true,
      latitude: true,
      longitude: true,
      isAvailable: true,
      gender: true,
      birthDate: true,
      lastDonationDate: true,
    },
  });
  const responseRates = await getDonorResponseRates(donors.map((donor) => donor.userId));
  const candidates = donors.map((donor) => ({
    ...donor,
    responseRate: responseRates.get(donor.userId),
  }));
  const matchResult = findMatches(input, candidates, { today: createdAt });

  // 2. İlk OSRM_CANDIDATE_LIMIT aday için OSRM table servisinden yol mesafesi al
  const candidatesForRoad = matchResult.matches.slice(0, OSRM_CANDIDATE_LIMIT).map((m) => ({
    latitude: m.donor.latitude,
    longitude: m.donor.longitude,
  }));
  const roadDistances = await getRoadDistances(input, candidatesForRoad, {
    baseUrl: env.OSRM_URL,
  });
  const finalMatches = applyRoadDistances(
    matchResult.matches,
    roadDistances,
    input.patientBloodType,
    matchResult.searchRadiusKm,
  );

  // 3. Tek işlemde talebi ve eşleşmeleri kaydet
  const request = await prisma.$transaction(async (tx) => {
    const created = await tx.bloodRequest.create({
      data: {
        ...input,
        requesterId: finalRequesterId,
        createdAt,
        expiresAt: new Date(createdAt.getTime() + REQUEST_TTL_MS),
        searchRadiusKm: matchResult.searchRadiusKm,
      },
    });

    // status yazılmaz: eşleşmeler "pending" doğar, e-postası gidenler "notified" olur (B15).
    await tx.match.createMany({
      data: finalMatches.map((match) => ({
        requestId: created.id,
        donorId: match.donor.userId,
        rank: match.rank,
        score: match.score,
        distanceKm: match.distanceKm,
        roadDistanceKm: match.roadDistanceKm,
        roadDurationMin: match.roadDurationMin,
        distanceSource: match.distanceSource,
      })),
    });

    return tx.bloodRequest.findUniqueOrThrow({
      where: { id: created.id },
      include: withMatchCount,
    });
  });

  // 4. Eşleşme varsa en iyi K bağışçıya otomatik e-posta (N3), yoksa talep edene bildirim (N8)
  if (finalMatches.length === 0) {
    await notifyRequesterNoMatch(request.id);
  } else {
    await notifyMatchedDonors(request.id);
  }

  return toBloodRequestDto(request);
}

// Talep detayındaki harita ve sıralı liste bu yanıttan çizilir.
// Gizlilik kuralı (B12): Kabul edilene kadar konum ~500 m'ye yuvarlanır ve phone null döner;
// kabul etmiş bağışçının tam konumu ve telefonu döner. E-posta hiçbir durumda dönmez.
// Başkasının talebinde veya talep yoksa 404 NOT_FOUND döner (B10).
export async function getRequestMatches(
  id: string,
  requesterId?: string,
): Promise<MatchesResponse> {
  const request = await prisma.bloodRequest.findUnique({
    where: { id },
    select: {
      id: true,
      requesterId: true,
      searchRadiusKm: true,
      matches: {
        orderBy: { rank: "asc" },
        include: { donor: { include: { user: { select: { name: true, phone: true } } } } },
      },
    },
  });
  if (!request || (requesterId && request.requesterId !== requesterId)) {
    throw new HttpError(404, "NOT_FOUND", "Talep bulunamadı.");
  }

  return {
    requestId: request.id,
    searchRadiusKm: request.searchRadiusKm,
    matches: request.matches.map((m) => {
      const isRevealed = m.status === "accepted" || m.status === "donated";
      const loc = isRevealed
        ? { latitude: m.donor.latitude, longitude: m.donor.longitude }
        : maskLocation({ latitude: m.donor.latitude, longitude: m.donor.longitude });

      return {
        id: m.id,
        rank: m.rank,
        status: m.status,
        notifiedAt: m.notifiedAt?.toISOString() ?? null,
        distanceKm: m.distanceKm,
        roadDistanceKm: m.roadDistanceKm,
        roadDurationMin: m.roadDurationMin,
        distanceSource: m.distanceSource,
        score: m.score,
        donor: {
          id: m.donor.userId,
          name: m.donor.user.name,
          bloodType: m.donor.bloodType,
          latitude: loc.latitude,
          longitude: loc.longitude,
          phone: isRevealed ? (m.donor.user.phone ?? null) : null,
        },
      };
    }),
  };
}

const matchRouteCache = new Map<
  string,
  { coordinatesKey: string; result: Promise<RouteResponse["route"]>; expiresAt: number }
>();
const MAX_CACHED_ROUTES = 500;
const ROUTE_RETRY_DELAY_MS = 30_000;

export async function getMatchRoute(
  requestId: string,
  matchId: string,
  requesterId: string,
): Promise<RouteResponse> {
  const match = await prisma.match.findFirst({
    where: {
      id: matchId,
      requestId,
      status: { in: ["accepted", "donated"] },
      request: { requesterId },
    },
    select: {
      donor: { select: { latitude: true, longitude: true } },
      request: { select: { latitude: true, longitude: true } },
    },
  });
  if (!match) {
    throw new HttpError(404, "NOT_FOUND", "Eşleşme bulunamadı.");
  }

  const { donor, request } = match;
  const coordinatesKey = [
    donor.latitude,
    donor.longitude,
    request.latitude,
    request.longitude,
  ].join(",");
  const cached = matchRouteCache.get(matchId);
  if (cached?.coordinatesKey === coordinatesKey && cached.expiresAt > Date.now()) {
    return { route: await cached.result };
  }

  matchRouteCache.delete(matchId);
  if (matchRouteCache.size >= MAX_CACHED_ROUTES) {
    const oldest = matchRouteCache.keys().next();
    if (!oldest.done) {
      matchRouteCache.delete(oldest.value);
    }
  }
  const entry = {
    coordinatesKey,
    result: getRoute(donor, request, { baseUrl: env.OSRM_URL }),
    expiresAt: Infinity,
  };
  matchRouteCache.set(matchId, entry);
  const route = await entry.result;
  if (!route) {
    entry.expiresAt = Date.now() + ROUTE_RETRY_DELAY_MS;
  }
  return { route };
}

// Talebi döner. Başkasının talebinde veya talep yoksa 404 NOT_FOUND döner (B10).
export async function getRequest(id: string, requesterId?: string): Promise<BloodRequestDto> {
  const request = await prisma.bloodRequest.findUnique({ where: { id }, include: withMatchCount });
  if (!request || (requesterId && request.requesterId !== requesterId)) {
    throw new HttpError(404, "NOT_FOUND", "Talep bulunamadı.");
  }
  return toBloodRequestDto(request);
}

// Talep edenin kendi taleplerini en yeniden en eskiye listeler (B11).
export async function listMyRequests(requesterId: string): Promise<BloodRequestDto[]> {
  const requests = await prisma.bloodRequest.findMany({
    where: { requesterId },
    orderBy: { createdAt: "desc" },
    include: withMatchCount,
  });
  return requests.map(toBloodRequestDto);
}

// Talebi fulfilled ya da cancelled olarak kapatır (B11).
// Yanıt bekleyen (pending ve notified) eşleşmeler expired yapılır.
export async function updateRequestStatus(
  id: string,
  requesterId: string,
  status: "fulfilled" | "cancelled",
): Promise<BloodRequestDto> {
  const request = await prisma.bloodRequest.findUnique({
    where: { id },
    include: withMatchCount,
  });

  if (!request || request.requesterId !== requesterId) {
    throw new HttpError(404, "NOT_FOUND", "Talep bulunamadı.");
  }

  if (request.status !== "open") {
    throw new HttpError(409, "INVALID_STATUS", "Bu talep zaten kapatılmış.");
  }

  const updated = await prisma.$transaction(async (tx) => {
    const res = await tx.bloodRequest.update({
      where: { id },
      data: { status },
      include: withMatchCount,
    });

    await tx.match.updateMany({
      where: {
        requestId: id,
        status: { in: ["pending", "notified"] },
      },
      data: { status: "expired" },
    });

    return res;
  });

  if (status === "fulfilled") {
    await notifyRequesterFulfilled(updated.id);
  }

  return toBloodRequestDto(updated);
}

/**
 * Kabul etmiş bir eşleşmeyi "donated" olarak işaretler (M8):
 * - Talep yoksa ya da talep eden uyuşmuyorsa 404 NOT_FOUND.
 * - Eşleşme bu talebe ait değilse 404 NOT_FOUND.
 * - Eşleşme status "accepted" değilse 409 INVALID_STATUS.
 * - Transaction içinde eşleşme "donated" olur (respondedAt korunur), bağışçının lastDonationDate'i
 *   bugüne (UTC gün) çekilir; toplam donated sayısı >= unitsNeeded ise talep "fulfilled" ve kalan
 *   pending/notified eşleşmeler "expired" yapılır.
 */
export async function markDonated(
  requestId: string,
  matchId: string,
  requesterId: string,
): Promise<MatchDto> {
  const request = await prisma.bloodRequest.findUnique({
    where: { id: requestId },
    select: { id: true, requesterId: true, unitsNeeded: true, status: true },
  });

  if (!request || request.requesterId !== requesterId) {
    throw new HttpError(404, "NOT_FOUND", "Talep bulunamadı.");
  }

  const existingMatch = await prisma.match.findFirst({
    where: { id: matchId, requestId },
    select: { id: true, donorId: true, status: true },
  });

  if (!existingMatch) {
    throw new HttpError(404, "NOT_FOUND", "Eşleşme bulunamadı.");
  }

  if (existingMatch.status !== "accepted") {
    throw new HttpError(
      409,
      "INVALID_STATUS",
      "Yalnızca kabul eden bağışçı için bağış işaretlenebilir.",
    );
  }

  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const { updatedMatch, becameFulfilled } = await prisma.$transaction(async (tx) => {
    const updatedCount = await tx.match.updateMany({
      where: { id: matchId, requestId, status: "accepted" },
      data: { status: "donated" },
    });
    if (updatedCount.count === 0) {
      throw new HttpError(
        409,
        "INVALID_STATUS",
        "Yalnızca kabul eden bağışçı için bağış işaretlenebilir.",
      );
    }

    await tx.donor.update({
      where: { userId: existingMatch.donorId },
      data: { lastDonationDate: todayUtc },
    });

    const donatedCount = await tx.match.count({
      where: { requestId, status: "donated" },
    });

    let fulfilledNow = false;
    if (donatedCount >= request.unitsNeeded && request.status === "open") {
      await tx.bloodRequest.update({
        where: { id: requestId },
        data: { status: "fulfilled" },
      });

      await tx.match.updateMany({
        where: {
          requestId,
          status: { in: ["pending", "notified"] },
        },
        data: { status: "expired" },
      });
      fulfilledNow = true;
    }

    const fresh = await tx.match.findUniqueOrThrow({
      where: { id: matchId },
      include: { donor: { include: { user: { select: { name: true, phone: true } } } } },
    });

    return { updatedMatch: fresh, becameFulfilled: fulfilledNow };
  });

  if (becameFulfilled) {
    // TODO N8: notifyRequesterFulfilled(requestId)
  }

  return {
    id: updatedMatch.id,
    rank: updatedMatch.rank,
    status: updatedMatch.status,
    notifiedAt: updatedMatch.notifiedAt?.toISOString() ?? null,
    distanceKm: updatedMatch.distanceKm,
    roadDistanceKm: updatedMatch.roadDistanceKm,
    roadDurationMin: updatedMatch.roadDurationMin,
    distanceSource: updatedMatch.distanceSource,
    score: updatedMatch.score,
    donor: {
      id: updatedMatch.donor.userId,
      name: updatedMatch.donor.user.name,
      bloodType: updatedMatch.donor.bloodType,
      latitude: updatedMatch.donor.latitude,
      longitude: updatedMatch.donor.longitude,
      phone: updatedMatch.donor.user.phone ?? null,
    },
  };
}

export { closeExpiredRequests, startExpirationJob } from "./expiration.ts";
