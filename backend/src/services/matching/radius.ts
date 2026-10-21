/**
 * Yarıçap Genişletme Modülü (M3 Görevi)
 *
 * Acil kan taleplerinde bağışçı arama yarıçapını kademeli olarak genişleten saf (pure) fonksiyonlar.
 *
 * Kurallar (CLAUDE.md ve docs/GOREV_DAGILIMI.md):
 * - Başlangıç yarıçapı: 5 km
 * - Kademeler: 5 → 10 → 25 → 50 km (RADIUS_STEPS)
 * - Hedef bağışçı sayısı: K = 3 × unitsNeeded (DONOR_MULTIPLIER_K = 3)
 * - Bir kademedeki uyumlu bağışçı sayısı K veya daha fazla ise o kademede durulur.
 * - Yetersizse bir sonraki kademeye geçilir.
 * - 50 km'de K sayısına ulaşılamasa bile 50 km'de durulur (tavan sınır) ve bulunanlar döner.
 * - 50 km'nin ötesindeki bağışçılar eşleştirmeye dahil edilmez.
 * - Eşleşen bağışçılar mesafeye göre artan sırada (en yakından en uzağa) sıralanır.
 */

import type { RadiusExpansionResult, RadiusStep } from "./types.ts";

export const RADIUS_STEPS = [5, 10, 25, 50] as const;
export const INITIAL_RADIUS_KM: RadiusStep = 5;
export const MAX_RADIUS_KM: RadiusStep = 50;
export const DONOR_MULTIPLIER_K = 3;

/**
 * Verilen talep ünite sayısına göre hedeflenen bağışçı sayısını (K = 3 × unitsNeeded) hesaplar.
 *
 * @param unitsNeeded - Talep edilen kan ünitesi sayısı (1-10 arası pozitif tam sayı)
 * @returns Hedeflenen bağışçı sayısı (K)
 * @throws {TypeError} unitsNeeded sayı değilse
 * @throws {RangeError} unitsNeeded pozitif tam sayı değilse
 */
export function calculateTargetDonorCount(unitsNeeded: number): number {
  if (typeof unitsNeeded !== "number" || !Number.isFinite(unitsNeeded)) {
    throw new TypeError(
      `Gereken ünite sayısı bir sayı olmalıdır. Alınan: ${unitsNeeded === null ? "null" : typeof unitsNeeded}`,
    );
  }

  if (!Number.isInteger(unitsNeeded) || unitsNeeded <= 0) {
    throw new RangeError(
      `Gereken ünite sayısı pozitif bir tam sayı olmalıdır. Alınan: ${unitsNeeded}`,
    );
  }

  return unitsNeeded * DONOR_MULTIPLIER_K;
}

/**
 * Uyumlu adayların mesafe değerlerine ve talep edilen ünite sayısına göre
 * ulaşılacak nihai arama yarıçapını (5, 10, 25 ya da 50 km) belirler.
 *
 * @param candidateDistances - Uyumlu ve müsait adayların km cinsinden mesafe dizisi
 * @param unitsNeeded - Talep edilen ünite sayısı
 * @returns Nihai arama yarıçapı (5 | 10 | 25 | 50)
 */
export function determineSearchRadius(
  candidateDistances: readonly number[],
  unitsNeeded: number,
): RadiusStep {
  const targetCount = calculateTargetDonorCount(unitsNeeded);

  for (const step of RADIUS_STEPS) {
    const countInStep = candidateDistances.filter(
      (d) => typeof d === "number" && Number.isFinite(d) && d >= 0 && d <= step,
    ).length;

    // Hedefe ulaşıldıysa veya en büyük kademeye (50 km) gelindiyse bu yarıçapta durulur
    if (countInStep >= targetCount || step === MAX_RADIUS_KM) {
      return step;
    }
  }

  return MAX_RADIUS_KM;
}

/**
 * Uyumlu ve müsait bağışçı adaylarını kademeli yarıçap genişletme kuralına göre süzer ve sıralar.
 * Veritabanından bağımsız saf (pure) fonksiyondur, girdi dizisini mutasyona uğratmaz.
 *
 * @param candidates - distanceKm özelliğine sahip adaylar dizisi
 * @param unitsNeeded - Talep edilen kan ünitesi sayısı
 * @returns Yarıçap genişletme sonucu (son yarıçap, hedef sayı, sıralı adaylar)
 *
 * @example
 * const donors = [
 *   { id: '1', distanceKm: 3.2 },
 *   { id: '2', distanceKm: 8.5 },
 *   { id: '3', distanceKm: 9.1 },
 *   { id: '4', distanceKm: 12.0 },
 * ];
 * // 1 ünite talep (K = 3 bağışçı hedefi)
 * // 5 km'de 1 bağışçı var (< 3) -> 10 km'ye genişler
 * // 10 km'de 3 bağışçı var (>= 3) -> 10 km'de durur
 * const result = expandRadius(donors, 1);
 * // result.searchRadiusKm === 10
 * // result.matchedCandidates.length === 3
 */
export function expandRadius<T extends { distanceKm: number }>(
  candidates: readonly T[],
  unitsNeeded: number,
): RadiusExpansionResult<T> {
  const targetCount = calculateTargetDonorCount(unitsNeeded);

  if (!Array.isArray(candidates)) {
    throw new TypeError("Adaylar bir dizi olmalıdır.");
  }

  // Geçerli mesafeye sahip adayları doğrula ve 50 km içindekileri al
  const validCandidatesWithinMax: T[] = [];
  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== "object") {
      throw new TypeError("Her aday bir nesne olmalıdır.");
    }
    const { distanceKm } = candidate;
    if (typeof distanceKm !== "number" || !Number.isFinite(distanceKm) || distanceKm < 0) {
      throw new TypeError(
        `Adayın distanceKm değeri negatif olmayan sonlu bir sayı olmalıdır. Alınan: ${distanceKm}`,
      );
    }
    if (distanceKm <= MAX_RADIUS_KM) {
      validCandidatesWithinMax.push(candidate);
    }
  }

  // Mesafeye göre artan sırada sırala (saf fonksiyon, kopya dizi)
  const sortedCandidates = [...validCandidatesWithinMax].sort(
    (a, b) => a.distanceKm - b.distanceKm,
  );

  // Kademeleri sırayla dene: 5 -> 10 -> 25 -> 50 km
  let finalRadius: RadiusStep = MAX_RADIUS_KM;

  for (const step of RADIUS_STEPS) {
    const matchesInStep = sortedCandidates.filter((c) => c.distanceKm <= step);
    if (matchesInStep.length >= targetCount || step === MAX_RADIUS_KM) {
      finalRadius = step;
      break;
    }
  }

  const matchedCandidates = sortedCandidates.filter((c) => c.distanceKm <= finalRadius);

  return {
    searchRadiusKm: finalRadius,
    targetCount,
    matchedCandidates,
    totalAvailableWithinMaxRadius: sortedCandidates.length,
  };
}

/**
 * Belirli bir yarıçap (km) içindeki adayları filtreleyip mesafeye göre sıralayan yardımcı fonksiyon.
 *
 * @param candidates - Adaylar dizisi
 * @param maxDistanceKm - Maksimum mesafe (km)
 * @returns maxDistanceKm içindeki mesafeye göre sıralı adaylar
 */
export function filterByRadius<T extends { distanceKm: number }>(
  candidates: readonly T[],
  maxDistanceKm: number,
): T[] {
  if (!Array.isArray(candidates)) {
    throw new TypeError("Adaylar bir dizi olmalıdır.");
  }
  if (typeof maxDistanceKm !== "number" || !Number.isFinite(maxDistanceKm) || maxDistanceKm < 0) {
    throw new TypeError("Maksimum mesafe negatif olmayan sonlu bir sayı olmalıdır.");
  }

  return candidates
    .filter((c) => c && typeof c.distanceKm === "number" && c.distanceKm <= maxDistanceKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}
