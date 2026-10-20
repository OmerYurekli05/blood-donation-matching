/**
 * Kan Grubu Uyumluluk Matrisi (M1 Görevi)
 *
 * Eritrosit (kırmızı kan hücresi) uyumluluk kuralları:
 * - 0- (O-): Evrensel verici (tüm gruplara verebilir, sadece 0-'den alabilir).
 * - AB+ (AB+): Evrensel alıcı (tüm gruplardan alabilir, sadece AB+'ya verebilir).
 * - Rh- alıcı yalnızca Rh- vericilerden kan alabilir.
 * - Rh+ alıcı hem Rh+ hem Rh- vericilerden kan alabilir.
 *
 * Proje dokümanlarına (CLAUDE.md ve docs/GOREV_DAGILIMI.md) tam uyumludur.
 */

import {
  BLOOD_TYPES,
  type BloodType,
  type BloodTypeInput,
  type CompatibilityMatrix,
  type PrismaBloodType
} from './types';

export { BLOOD_TYPES };
export type { BloodType, BloodTypeInput, CompatibilityMatrix, PrismaBloodType };

/**
 * Alıcı (hasta) kan grubuna göre kan verebilecek uyumlu bağışçı kan grupları matrisi.
 *
 * | Alıcı | Uyumlu Bağışçılar                                 |
 * |-------|---------------------------------------------------|
 * | 0-    | 0-                                                |
 * | 0+    | 0-, 0+                                            |
 * | A-    | 0-, A-                                            |
 * | A+    | 0-, 0+, A-, A+                                    |
 * | B-    | 0-, B-                                            |
 * | B+    | 0-, 0+, B-, B+                                    |
 * | AB-   | 0-, A-, B-, AB-                                   |
 * | AB+   | 0-, 0+, A-, A+, B-, B+, AB-, AB+ (hepsi)          |
 */
export const COMPATIBILITY: CompatibilityMatrix = Object.freeze({
  '0-': Object.freeze(['0-'] as const),
  '0+': Object.freeze(['0-', '0+'] as const),
  'A-': Object.freeze(['0-', 'A-'] as const),
  'A+': Object.freeze(['0-', '0+', 'A-', 'A+'] as const),
  'B-': Object.freeze(['0-', 'B-'] as const),
  'B+': Object.freeze(['0-', '0+', 'B-', 'B+'] as const),
  'AB-': Object.freeze(['0-', 'A-', 'B-', 'AB-'] as const),
  'AB+': Object.freeze(['0-', '0+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'] as const)
});

/**
 * Prisma enum değerleri ve uluslararası 'O' harfi gösterimlerini
 * projenin kanonik kan grubu formatına eşleyen harita.
 */
export const ALIAS_MAP: Readonly<Record<string, BloodType>> = Object.freeze({
  // Harf O varyasyonları (O+ -> 0+, O- -> 0-)
  'O-': '0-',
  'O+': '0+',
  // Prisma enum varyasyonları
  'A_POS': 'A+',
  'A_NEG': 'A-',
  'B_POS': 'B+',
  'B_NEG': 'B-',
  'AB_POS': 'AB+',
  'AB_NEG': 'AB-',
  '0_POS': '0+',
  '0_NEG': '0-',
  'O_POS': '0+',
  'O_NEG': '0-',
  'ZERO_POS': '0+',
  'ZERO_NEG': '0-'
});

/**
 * Kan grubu ifadesini standart kanonik formata (örn. 'A+', '0-') dönüştürür.
 * Büyük/küçük harf, boşluk ve 'O' harfi toleranslıdır.
 *
 * @param bloodType - Kan grubu ('A+', '0-', 'O+', 'a_pos' vb.)
 * @returns Kanonik format ('0-', '0+', 'A+', ...)
 * @throws {TypeError} String olmayan parametre girilirse
 * @throws {Error} Geçersiz veya tanımsız bir kan grubu verildiğinde
 */
export function normalizeBloodType(bloodType: unknown): BloodType {
  if (typeof bloodType !== 'string') {
    throw new TypeError(
      `Kan grubu metin (string) olmalıdır. Alınan: ${bloodType === null ? 'null' : typeof bloodType}`
    );
  }

  const cleaned = bloodType.trim().toUpperCase();

  // Zaten kanonik listede varsa doğrudan dön
  if (cleaned in COMPATIBILITY) {
    return cleaned as BloodType;
  }

  // Alias / Prisma enum haritasında varsa dön
  if (cleaned in ALIAS_MAP) {
    return ALIAS_MAP[cleaned];
  }

  // 'O' ile başlayanları 0'a çevirmeyi dene (örn: 'o+' -> '0+')
  if (cleaned.startsWith('O')) {
    const zeroSubstituted = ('0' + cleaned.slice(1)) as BloodType;
    if (zeroSubstituted in COMPATIBILITY) {
      return zeroSubstituted;
    }
  }

  throw new Error(
    `Geçersiz kan grubu: "${bloodType}". Desteklenen kan grupları: ${BLOOD_TYPES.join(', ')}`
  );
}

/**
 * Verilen kan grubunun geçerli olup olmadığını doğrulayan TypeScript Type Guard.
 *
 * @param bloodType - Kontrol edilecek değer
 * @returns bloodType geçerli bir kan grubuysa true, aksi halde false
 */
export function isValidBloodType(bloodType: unknown): bloodType is BloodType {
  try {
    normalizeBloodType(bloodType);
    return true;
  } catch {
    return false;
  }
}

/**
 * Alıcı (hasta) kan grubuna göre kan verebilecek uyumlu bağışçı kan gruplarının dizisini döner.
 *
 * @param recipientType - Alıcının kan grubu ('A+', '0-', 'AB+' vb.)
 * @returns Uyumlu bağışçı kan grupları dizisi (klonlanmış dizi)
 * @throws {Error} Geçersiz bir kan grubu girilirse
 *
 * @example
 * getCompatibleDonorTypes('A-'); // ['0-', 'A-']
 * getCompatibleDonorTypes('0-'); // ['0-']
 * getCompatibleDonorTypes('AB+'); // ['0-', '0+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+']
 */
export function getCompatibleDonorTypes(recipientType: BloodTypeInput): BloodType[] {
  const normalized = normalizeBloodType(recipientType);
  // Dışarıdan gelen işlemlerin matrisi değiştirmesini önlemek için kopya dizi dönüyoruz
  return [...COMPATIBILITY[normalized]];
}

/**
 * İki kan grubu arasındaki uyumluluğu doğrudan sorgulayan yardımcı fonksiyon.
 *
 * @param recipientType - Alıcı kan grubu
 * @param donorType - Bağışçı kan grubu
 * @returns Bağışçı alıcıya kan verebiliyorsa true, aksi halde false
 */
export function isBloodTypeCompatible(
  recipientType: BloodTypeInput,
  donorType: BloodTypeInput
): boolean {
  const compatibleDonors = getCompatibleDonorTypes(recipientType);
  const normalizedDonor = normalizeBloodType(donorType);
  return compatibleDonors.includes(normalizedDonor);
}
