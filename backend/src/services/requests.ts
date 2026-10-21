import type { BloodRequestDto, CreateRequestInput } from "@bdm/shared";
import { prisma } from "../lib/prisma.ts";
import type { BloodRequest } from "../generated/prisma/client.ts";
import { DEMO_REQUESTER_EMAIL } from "../config/demo.ts";
import { HttpError } from "../utils/http-error.ts";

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

// Eşleştirme (findMatches) B7'de bu fonksiyondan sonra çağrılacak; o zamana kadar
// searchRadiusKm başlangıç değeri (5) ve matchCount 0 döner.
export async function createRequest(input: CreateRequestInput): Promise<BloodRequestDto> {
  const requesterId = await getDemoRequesterId();
  const createdAt = new Date();

  const request = await prisma.bloodRequest.create({
    data: {
      ...input,
      requesterId,
      createdAt,
      expiresAt: new Date(createdAt.getTime() + REQUEST_TTL_MS),
    },
    include: withMatchCount,
  });
  return toBloodRequestDto(request);
}

export async function getRequest(id: string): Promise<BloodRequestDto> {
  const request = await prisma.bloodRequest.findUnique({ where: { id }, include: withMatchCount });
  if (!request) {
    throw new HttpError(404, "NOT_FOUND", "Talep bulunamadı.");
  }
  return toBloodRequestDto(request);
}
