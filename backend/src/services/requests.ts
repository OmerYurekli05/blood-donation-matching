import type { BloodRequestDto, CreateRequestInput, MatchesResponse } from "@bdm/shared";
import { prisma } from "../lib/prisma.ts";
import { findMatches, getCompatibleDonorTypes } from "./matching/index.ts";
import type { BloodRequest } from "../generated/prisma/client.ts";
import { DEMO_REQUESTER_EMAIL } from "../config/demo.ts";
import { HttpError } from "../utils/http-error.ts";
import { notifyMatchedDonors } from "./notification.ts";

// Talep, oluşturulduktan 48 saat sonra süresi dolmuş sayılır (docs/API.md).
const REQUEST_TTL_MS = 48 * 60 * 60 * 1000;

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

// Vizede giriş yok: bütün talepler seed'deki demo talep eden hesabına yazılır.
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

// Talep kaydedilir, eşleştirme (findMatches) çalıştırılır ve bulunan bağışçılar matches'e
// yazılır (docs/API.md, POST /api/requests adım 1–3). Hepsi tek işlemde: eşleştirme
// hata verirse talep de kaydedilmez. En iyi K bağışçıya e-posta otomatik gönderilir (N3).
export async function createRequest(input: CreateRequestInput): Promise<BloodRequestDto> {
  const requesterId = await getDemoRequesterId();
  const createdAt = new Date();

  const request = await prisma.$transaction(async (tx) => {
    const created = await tx.bloodRequest.create({
      data: {
        ...input,
        requesterId,
        createdAt,
        expiresAt: new Date(createdAt.getTime() + REQUEST_TTL_MS),
      },
    });

    // Veritabanında müsait ve uyumlu gruplar süzülür; mesafe ve yarıçap findMatches'te.
    const donors = await tx.donor.findMany({
      where: {
        isAvailable: true,
        bloodType: { in: getCompatibleDonorTypes(input.patientBloodType) },
      },
      select: { userId: true, bloodType: true, latitude: true, longitude: true, isAvailable: true },
    });
    const result = findMatches(input, donors);

    // Eşleşmeler kaydedilir; ardından notifyMatchedDonors ile ilk K bağışçıya e-posta gönderilir.
    await tx.match.createMany({
      data: result.matches.map((m) => ({
        requestId: created.id,
        donorId: m.donor.userId,
        rank: m.rank,
        distanceKm: m.distanceKm,
        distanceSource: m.distanceSource,
      })),
    });

    return tx.bloodRequest.update({
      where: { id: created.id },
      data: { searchRadiusKm: result.searchRadiusKm },
      include: withMatchCount,
    });
  });

  await notifyMatchedDonors(request.id);

  return toBloodRequestDto(request);
}

// Talep detayındaki harita ve sıralı liste bu yanıttan çizilir. Bağışçının telefonu ve
// e-postası dönmez (docs/API.md).
export async function getRequestMatches(id: string): Promise<MatchesResponse> {
  const request = await prisma.bloodRequest.findUnique({
    where: { id },
    select: {
      id: true,
      searchRadiusKm: true,
      matches: {
        orderBy: { rank: "asc" },
        include: { donor: { include: { user: { select: { name: true } } } } },
      },
    },
  });
  if (!request) {
    throw new HttpError(404, "NOT_FOUND", "Talep bulunamadı.");
  }

  return {
    requestId: request.id,
    searchRadiusKm: request.searchRadiusKm,
    matches: request.matches.map((m) => ({
      id: m.id,
      rank: m.rank,
      status: m.status,
      notifiedAt: m.notifiedAt?.toISOString() ?? null,
      distanceKm: m.distanceKm,
      roadDistanceKm: m.roadDistanceKm,
      roadDurationMin: m.roadDurationMin,
      distanceSource: m.distanceSource,
      donor: {
        id: m.donor.userId,
        name: m.donor.user.name,
        bloodType: m.donor.bloodType,
        latitude: m.donor.latitude,
        longitude: m.donor.longitude,
      },
    })),
  };
}

export async function getRequest(id: string): Promise<BloodRequestDto> {
  const request = await prisma.bloodRequest.findUnique({ where: { id }, include: withMatchCount });
  if (!request) {
    throw new HttpError(404, "NOT_FOUND", "Talep bulunamadı.");
  }
  return toBloodRequestDto(request);
}
