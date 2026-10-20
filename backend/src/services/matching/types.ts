/**
 * Eşleştirme Motoru Tipleri ve Arayüzleri (Matching Service Types)
 *
 * M1 (Uyumluluk Matrisi) ve M2 (Haversine Mesafe) modülleri için
 * tip tanımları, kanonik kan grupları ve koordinat arayüzleri.
 */

/**
 * Kanonik 8 temel eritrosit kan grubu
 */
export const BLOOD_TYPES = [
  '0-',
  '0+',
  'A-',
  'A+',
  'B-',
  'B+',
  'AB-',
  'AB+'
] as const;

/**
 * Kanonik kan grubu tipi
 */
export type BloodType = (typeof BLOOD_TYPES)[number];

/**
 * Prisma ORM şemasında ve dış servislerde kullanılan enum değerleri
 */
export type PrismaBloodType =
  | 'A_POS'
  | 'A_NEG'
  | 'B_POS'
  | 'B_NEG'
  | 'AB_POS'
  | 'AB_NEG'
  | '0_POS'
  | '0_NEG'
  | 'O_POS'
  | 'O_NEG'
  | 'ZERO_POS'
  | 'ZERO_NEG';

/**
 * normalizeBloodType ve diğer fonksiyonların kabul ettiği esnek kan grubu girdisi
 */
export type BloodTypeInput = BloodType | PrismaBloodType | string;

/**
 * Kan grubu uyumluluk matrisi tipi (Alıcı -> Uyumlu Bağışçılar)
 */
export type CompatibilityMatrix = Readonly<Record<BloodType, readonly BloodType[]>>;

/**
 * Coğrafi koordinat formatları
 */
export interface CoordinatesLatLon {
  lat: number;
  lon: number;
}

export interface CoordinatesLatLng {
  lat: number;
  lng: number;
}

export interface CoordinatesFull {
  latitude: number;
  longitude: number;
}

/**
 * calculateDistance fonksiyonunun kabul ettiği koordinat nesnesi
 */
export type CoordinatePoint = CoordinatesLatLon | CoordinatesLatLng | CoordinatesFull;

/**
 * Mesafe hesaplama seçenekleri
 */
export interface DistanceOptions {
  /**
   * Sonucun yuvarlanacağı ondalık basamak sayısı (örn: 1 -> 64.5)
   */
  decimals?: number;
}
