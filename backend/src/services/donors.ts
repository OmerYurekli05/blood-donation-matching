import type {
  DonorMatchesResponse,
  MatchStatus,
  MeResponse,
  UpdateDonorProfileInput,
} from "@bdm/shared";
import type { Prisma } from "../generated/prisma/client.ts";
import { prisma } from "../lib/prisma.ts";
import { HttpError } from "../utils/http-error.ts";
import { toUserDto } from "./auth.ts";
import { matchDonorToOpenRequests } from "./rematch.ts";

// "YYYY-MM-DD" ⇄ Date. @db.Date sütunları UTC gece yarısı olarak okunur.
const toDate = (value: string | null) => (value ? new Date(value) : null);

// Bağışçı panelinde yalnızca kendisine bildirim gitmiş eşleşmeler listelenir (B5).
const VISIBLE_DONOR_MATCH_STATUSES: MatchStatus[] = ["notified", "accepted", "declined", "donated"];

async function findDonorUserOrThrow(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { donor: true },
  });
  if (!user) {
    throw new HttpError(401, "UNAUTHORIZED", "Oturum açmanız gerekiyor.");
  }
  if (!user.donor) {
    throw new HttpError(404, "NOT_FOUND", "Bağışçı profili bulunamadı.");
  }
  return { ...user, donor: user.donor };
}

export async function getMyProfile(userId: string): Promise<MeResponse> {
  const user = await findDonorUserOrThrow(userId);
  return { user: toUserDto(user) };
}

export async function updateMyProfile(
  userId: string,
  input: UpdateDonorProfileInput,
): Promise<MeResponse> {
  const existing = await findDonorUserOrThrow(userId);

  const userData: Prisma.UserUpdateInput = {};
  if (input.name !== undefined) {
    userData.name = input.name;
  }
  if (input.phone !== undefined) {
    userData.phone = input.phone || null;
  }

  const donorData: Prisma.DonorUpdateWithoutUserInput = {};
  if (input.bloodType !== undefined) {
    donorData.bloodType = input.bloodType;
  }
  if (input.latitude !== undefined) {
    donorData.latitude = input.latitude;
  }
  if (input.longitude !== undefined) {
    donorData.longitude = input.longitude;
  }
  if (input.gender !== undefined) {
    donorData.gender = input.gender;
  }
  if (input.birthDate !== undefined) {
    donorData.birthDate = toDate(input.birthDate);
  }
  if (input.lastDonationDate !== undefined) {
    donorData.lastDonationDate = toDate(input.lastDonationDate);
  }

  if (Object.keys(donorData).length > 0) {
    userData.donor = { update: donorData };
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: userData,
    include: { donor: true },
  });

  const locationChanged =
    (input.latitude !== undefined && input.latitude !== existing.donor.latitude) ||
    (input.longitude !== undefined && input.longitude !== existing.donor.longitude);

  if (locationChanged) {
    await matchDonorToOpenRequests(userId);
  }

  return { user: toUserDto(updated) };
}

export async function setAvailability(userId: string, isAvailable: boolean): Promise<MeResponse> {
  await findDonorUserOrThrow(userId);

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      donor: {
        update: { isAvailable },
      },
    },
    include: { donor: true },
  });

  if (isAvailable) {
    await matchDonorToOpenRequests(userId);
  }

  return { user: toUserDto(updated) };
}

export async function getMyMatches(userId: string): Promise<DonorMatchesResponse> {
  await findDonorUserOrThrow(userId);

  const matches = await prisma.match.findMany({
    where: {
      donorId: userId,
      status: { in: VISIBLE_DONOR_MATCH_STATUSES },
    },
    orderBy: { notifiedAt: "desc" },
    include: {
      request: {
        select: {
          id: true,
          patientBloodType: true,
          unitsNeeded: true,
          hospitalName: true,
          latitude: true,
          longitude: true,
          urgency: true,
          status: true,
          createdAt: true,
          expiresAt: true,
        },
      },
    },
  });

  return {
    matches: matches.map((m) => ({
      id: m.id,
      status: m.status,
      rank: m.rank,
      distanceKm: m.distanceKm,
      roadDistanceKm: m.roadDistanceKm,
      notifiedAt: m.notifiedAt?.toISOString() ?? null,
      request: {
        id: m.request.id,
        patientBloodType: m.request.patientBloodType,
        unitsNeeded: m.request.unitsNeeded,
        hospitalName: m.request.hospitalName,
        latitude: m.request.latitude,
        longitude: m.request.longitude,
        urgency: m.request.urgency,
        status: m.request.status,
        createdAt: m.request.createdAt.toISOString(),
        expiresAt: m.request.expiresAt.toISOString(),
      },
    })),
  };
}
