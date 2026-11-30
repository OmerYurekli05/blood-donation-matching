/**
 * Eşleştirme Motoru Tipleri ve Arayüzleri (Matching Service Types)
 *
 * M1 (Uyumluluk Matrisi) ve M2 (Haversine Mesafe) modülleri için
 * tip tanımları ve koordinat arayüzleri.
 *
 * Kan grupları (@bdm/shared):
 * 'A_POS' | 'A_NEG' | 'B_POS' | 'B_NEG' | 'AB_POS' | 'AB_NEG' | 'O_POS' | 'O_NEG'
 */

import { BLOOD_TYPES, BLOOD_TYPE_LABELS, type BloodType } from "@bdm/shared";
import type { DonorEligibilityCandidate } from "./eligibility.ts";

export { BLOOD_TYPES, BLOOD_TYPE_LABELS };
export type { BloodType };

/**
 * Kan grubu uyumluluk matrisi tipi (Alıcı -> Uyumlu Bağışçılar)
 */
export type CompatibilityMatrix = Readonly<Record<BloodType, readonly BloodType[]>>;

/**
 * Coğrafi koordinat formatı (Enlem ve Boylam)
 * Prisma Donor ve BloodRequest modellerindeki latitude / longitude alanlarıyla tam uyumludur.
 */
export interface Coordinates {
  latitude: number;
  longitude: number;
}

/**
 * Geriye dönük uyumluluk ve takma ad
 */
export type CoordinatePoint = Coordinates;

/**
 * Mesafe hesaplama seçenekleri
 */
export interface DistanceOptions {
  /**
   * Sonucun yuvarlanacağı ondalık basamak sayısı (örn: 1 -> 64.5)
   */
  decimals?: number;
  today?: Date;
}

/**
 * Kademeli arama yarıçapı değerleri (kilometre)
 * 5 -> 10 -> 25 -> 50 km
 */
export type RadiusStep = 5 | 10 | 25 | 50;

/**
 * Yarıçap genişletme sonucu arayüzü
 */
export interface RadiusExpansionResult<T> {
  searchRadiusKm: RadiusStep;
  targetCount: number;
  matchedCandidates: T[];
  totalAvailableWithinMaxRadius: number;
}

/**
 * Talep girdisi arayüzü (findMatches fonksiyonu için)
 */
export interface MatchRequestInput {
  patientBloodType: BloodType;
  unitsNeeded: number;
  latitude: number;
  longitude: number;
}

/**
 * Bağışçı adayı arayüzü (findMatches fonksiyonu için)
 * En az kan grubu, enlem/boylam ve müsaitlik durumu alanlarını içerir.
 * Generic kullanım için ek alanlar (id, name vb.) korunur.
 */
export interface DonorCandidate extends DonorEligibilityCandidate {
  responseRate?: number;
  bloodType: BloodType;
  latitude: number;
  longitude: number;
  isAvailable: boolean;
  id?: string;
  userId?: string;
  [key: string]: unknown;
}

/**
 * Eşleşen tek bir bağışçı ve mesafe/sıralama sonucu
 */
export interface MatchItem<T = DonorCandidate> {
  rank: number;
  distanceKm: number;
  distanceSource: "haversine";
  donor: T;
  score: number;
}

/**
 * findMatches ana fonksiyonunun sonuç arayüzü
 */
export interface FindMatchesResult<T = DonorCandidate> {
  searchRadiusKm: RadiusStep;
  targetCount: number;
  matches: MatchItem<T>[];
  totalAvailableWithinMaxRadius: number;
  totalCompatible: number;
  totalExamined: number;
}

/**
 * Eşleştirme seçenekleri
 */
export interface MatchOptions {
  decimals?: number;
  today?: Date;
}
