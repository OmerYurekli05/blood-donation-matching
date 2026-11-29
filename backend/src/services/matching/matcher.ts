/**
 * Eşleştirme Motoru Ana Modülü (M4 Görevi)
 *
 * Acil kan talebi ile kayıtlı bağışçılar arasında uçtan uca eşleştirme yapan
 * veritabanından bağımsız saf (pure) fonksiyonlar.
 *
 * Eşleştirme Hattı Sırası (CLAUDE.md & docs/GOREV_DAGILIMI.md):
 * 1. Doğrulama: Talep ve bağışçı verilerinin geçerlilik denetimi
 * 2. Müsaitlik Süzgeci: isAvailable === true olan bağışçılar
 * 3. Kan Grubu Uyumluluk Süzgeci: isBloodTypeCompatible(patientBloodType, donor.bloodType)
 * 4. Haversine Kuş Uçuşu Mesafe: calculateDistance (kuş uçuşu km)
 * 5. Kademeli Yarıçap Genişletme (M3): 5 -> 10 -> 25 -> 50 km (K = 3 × unitsNeeded)
 * 6. Sıralama ve Derecelendirme (Rank): Ağırlıklı puana, eşitlikte mesafeye göre (1, 2, 3...)
 *
 * Veritabanından veya Express'ten tamamen bağımsız saf fonksiyondur.
 */

import { isBloodTypeCompatible, isValidBloodType } from "./compatibility.ts";
import { isEligible } from "./eligibility.ts";
import { calculateScore } from "./scoring.ts";
import { calculateDistance } from "./haversine.ts";
import { calculateTargetDonorCount, expandRadius, MAX_RADIUS_KM } from "./radius.ts";
import type {
  DonorCandidate,
  FindMatchesResult,
  MatchItem,
  MatchOptions,
  MatchRequestInput,
} from "./types.ts";

/**
 * Talep koordinatları ve kan grubu gereksinimlerini doğrular.
 */
function validateRequest(request: MatchRequestInput): void {
  if (!request || typeof request !== "object") {
    throw new TypeError("Talep parametresi geçerli bir nesne olmalıdır.");
  }

  if (!isValidBloodType(request.patientBloodType)) {
    throw new TypeError(
      `Geçersiz hasta kan grubu: ${String(request.patientBloodType)}. Uluslararası 8 gruptan biri olmalıdır.`,
    );
  }

  if (
    typeof request.unitsNeeded !== "number" ||
    !Number.isFinite(request.unitsNeeded) ||
    !Number.isInteger(request.unitsNeeded) ||
    request.unitsNeeded <= 0
  ) {
    throw new RangeError(
      `Talep edilen ünite sayısı pozitif bir tam sayı olmalıdır. Alınan: ${request.unitsNeeded}`,
    );
  }

  const { latitude, longitude } = request;
  if (typeof latitude !== "number" || !Number.isFinite(latitude)) {
    throw new TypeError(`Talep enlemi (latitude) geçerli bir sayı olmalıdır. Alınan: ${latitude}`);
  }
  if (latitude < -90 || latitude > 90) {
    throw new RangeError(`Talep enlemi [-90, 90] aralığında olmalıdır. Alınan: ${latitude}`);
  }

  if (typeof longitude !== "number" || !Number.isFinite(longitude)) {
    throw new TypeError(
      `Talep boylamı (longitude) geçerli bir sayı olmalıdır. Alınan: ${longitude}`,
    );
  }
  if (longitude < -180 || longitude > 180) {
    throw new RangeError(`Talep boylamı [-180, 180] aralığında olmalıdır. Alınan: ${longitude}`);
  }
}

/**
 * Bağışçı adayı nesnesinin koordinat ve kan grubu geçerliliğini doğrular.
 */
function validateDonor<T extends DonorCandidate>(donor: T, index: number): void {
  if (!donor || typeof donor !== "object") {
    throw new TypeError(`${index}. sıradaki bağışçı bir nesne olmalıdır.`);
  }

  if (!isValidBloodType(donor.bloodType)) {
    throw new TypeError(
      `${index}. sıradaki bağışçının kan grubu geçersiz: ${String(donor.bloodType)}`,
    );
  }

  const { latitude, longitude } = donor;
  if (typeof latitude !== "number" || !Number.isFinite(latitude)) {
    throw new TypeError(`${index}. sıradaki bağışçının enlemi geçerli bir sayı olmalıdır.`);
  }
  if (latitude < -90 || latitude > 90) {
    throw new RangeError(`${index}. sıradaki bağışçının enlemi [-90, 90] aralığında olmalıdır.`);
  }

  if (typeof longitude !== "number" || !Number.isFinite(longitude)) {
    throw new TypeError(`${index}. sıradaki bağışçının boylamı geçerli bir sayı olmalıdır.`);
  }
  if (longitude < -180 || longitude > 180) {
    throw new RangeError(`${index}. sıradaki bağışçının boylamı [-180, 180] aralığında olmalıdır.`);
  }

  if (typeof donor.isAvailable !== "boolean") {
    throw new TypeError(
      `${index}. sıradaki bağışçının isAvailable alanı mantıksal (boolean) olmalıdır.`,
    );
  }
}

/**
 * Acil kan talebi için uyumlu ve en yakın bağışçıları bulan ana eşleştirme fonksiyonu (M4).
 *
 * @param request - Hasta kan grubu, ünite sayısı ve konum koordinatları
 * @param donors - Kayıtlı bağışçı adayları listesi
 * @param options - İsteğe bağlı hesaplama seçenekleri (ondalık hassasiyet vb.)
 * @returns Eşleştirme sonucu (nihai arama yarıçapı, hedef K sayısı, puana göre sıralı bağışçılar)
 */
export function findMatches<T extends DonorCandidate = DonorCandidate>(
  request: MatchRequestInput,
  donors: readonly T[],
  options?: MatchOptions,
): FindMatchesResult<T> {
  // 1. Girdi doğrulamaları
  validateRequest(request);

  if (!Array.isArray(donors)) {
    throw new TypeError("Bağışçılar bir dizi olmalıdır.");
  }

  const targetCount = calculateTargetDonorCount(request.unitsNeeded);
  const totalExamined = donors.length;

  if (totalExamined === 0) {
    return {
      searchRadiusKm: MAX_RADIUS_KM,
      targetCount,
      matches: [],
      totalAvailableWithinMaxRadius: 0,
      totalCompatible: 0,
      totalExamined: 0,
    };
  }

  const requestCoords = {
    latitude: request.latitude,
    longitude: request.longitude,
  };

  // 2. Müsaitlik ve 3. Kan grubu uyumluluk süzgeci + 4. Haversine mesafe hesabı + eligibility
  const compatibleCandidates: Array<T & { distanceKm: number }> = [];

  const today = options?.today ?? new Date();

  for (let i = 0; i < donors.length; i++) {
    const donor = donors[i];
    validateDonor(donor, i);

    // Müsaitlik kontrolü (CLAUDE.md: is_available = true)
    if (!donor.isAvailable) {
      continue;
    }

    // Kan grubu uyumluluk matrisi kontrolü (M1)
    if (!isBloodTypeCompatible(request.patientBloodType, donor.bloodType)) {
      continue;
    }

    if (!isEligible(donor, today)) {
      continue;
    }

    // Haversine mesafesi (M2)
    const donorCoords = {
      latitude: donor.latitude,
      longitude: donor.longitude,
    };
    const distanceKm = calculateDistance(requestCoords, donorCoords, {
      decimals: options?.decimals ?? 2,
    });

    compatibleCandidates.push({
      ...donor,
      distanceKm,
    });
  }

  const totalCompatible = compatibleCandidates.length;

  // 5. Kademeli yarıçap genişletme (M3)
  const expansionResult = expandRadius(compatibleCandidates, request.unitsNeeded);

  const matches: MatchItem<T>[] = expansionResult.matchedCandidates
    .map((candidate) => ({
      distanceKm: candidate.distanceKm,
      distanceSource: "haversine" as const,
      donor: candidate,
      score: calculateScore({
        distanceKm: candidate.distanceKm,
        maxRadiusKm: expansionResult.searchRadiusKm,
        exactMatch: candidate.bloodType === request.patientBloodType,
        responseRate: candidate.responseRate,
      }),
    }))
    .sort((a, b) => b.score - a.score || a.distanceKm - b.distanceKm)
    .map((match, index) => ({ ...match, rank: index + 1 }));

  return {
    searchRadiusKm: expansionResult.searchRadiusKm,
    targetCount,
    matches,
    totalAvailableWithinMaxRadius: expansionResult.totalAvailableWithinMaxRadius,
    totalCompatible,
    totalExamined,
  };
}
