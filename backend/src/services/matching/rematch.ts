import { isBloodTypeCompatible } from "./compatibility.ts";
import { isEligible } from "./eligibility.ts";
import { calculateDistance } from "./haversine.ts";
import type { DonorCandidate, MatchRequestInput } from "./types.ts";

type OpenRequest = Pick<MatchRequestInput, "patientBloodType" | "latitude" | "longitude"> & {
  id: string;
  searchRadiusKm: number;
};

export function findRequestsForDonor(
  donor: DonorCandidate,
  openRequests: readonly OpenRequest[],
  today = new Date(),
): { requestId: string; distanceKm: number }[] {
  if (!donor.isAvailable || !isEligible(donor, today)) {
    return [];
  }

  const matches = [];
  for (const request of openRequests) {
    if (!isBloodTypeCompatible(request.patientBloodType, donor.bloodType)) {
      continue;
    }
    const distanceKm = calculateDistance(request, donor, { decimals: 2 });
    if (distanceKm <= request.searchRadiusKm) {
      matches.push({ requestId: request.id, distanceKm });
    }
  }
  return matches;
}
