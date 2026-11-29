import { describe, expect, it } from "vitest";
import { findRequestsForDonor } from "../src/services/matching/rematch.ts";

describe("findRequestsForDonor", () => {
  const donor = { bloodType: "A_POS", latitude: 0, longitude: 0, isAvailable: true } as const;
  const request = {
    id: "near",
    patientBloodType: "AB_POS",
    latitude: 0,
    longitude: 0,
    searchRadiusKm: 5,
  } as const;
  const today = new Date("2026-11-30");

  it("talebin kendi yarıçapını ve kan grubu uyumluluğunu kullanır", () => {
    expect(
      findRequestsForDonor(
        donor,
        [
          request,
          { ...request, id: "boundary", latitude: 0.01, searchRadiusKm: 1.11 },
          { ...request, id: "far", latitude: 0.05 },
          { ...request, id: "incompatible", patientBloodType: "O_NEG" },
        ],
        today,
      ),
    ).toEqual([
      { requestId: "near", distanceKm: 0 },
      { requestId: "boundary", distanceKm: 1.11 },
    ]);
  });

  it("müsait olmayan veya X2 kurallarına uymayan bağışçıyı eler", () => {
    expect(findRequestsForDonor({ ...donor, isAvailable: false }, [request], today)).toEqual([]);
    expect(
      findRequestsForDonor(
        {
          ...donor,
          gender: "male",
          lastDonationDate: "2026-10-31",
        },
        [request],
        today,
      ),
    ).toEqual([]);
  });
});
