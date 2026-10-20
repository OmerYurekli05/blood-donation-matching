/**
 * Kan Grubu Uyumluluk Matrisi (M1 Görevi)
 *
 * Eritrosit (kırmızı kan hücresi) uyumluluk kuralları:
 * - O_NEG (0-): Evrensel verici (tüm gruplara verebilir, sadece O_NEG'den alabilir).
 * - AB_POS (AB+): Evrensel alıcı (tüm gruplardan alabilir, sadece AB_POS'a verebilir).
 * - Rh- alıcı yalnızca Rh- vericilerden kan alabilir.
 * - Rh+ alıcı hem Rh+ hem Rh- vericilerden kan alabilir.
 *
 * Kan grupları kodda ve API'de @bdm/shared içinde tanımlı olan
 * A_POS, A_NEG, B_POS, B_NEG, AB_POS, AB_NEG, O_POS, O_NEG biçimindedir.
 * Ekranda gösterilecek etiketler için BLOOD_TYPE_LABELS kullanılır.
 *
 * Proje dokümanlarına (CLAUDE.md ve docs/GOREV_DAGILIMI.md) tam uyumludur.
 */

import { BLOOD_TYPES, BLOOD_TYPE_LABELS, type BloodType } from "@bdm/shared";
import type { CompatibilityMatrix } from "./types.ts";

export { BLOOD_TYPES, BLOOD_TYPE_LABELS };
export type { BloodType, CompatibilityMatrix };

/**
 * Alıcı (hasta) kan grubuna göre kan verebilecek uyumlu bağışçı kan grupları matrisi.
 *
 * | Alıcı   | Uyumlu Bağışçılar                                                |
 * |---------|------------------------------------------------------------------|
 * | O_NEG   | O_NEG                                                            |
 * | O_POS   | O_NEG, O_POS                                                     |
 * | A_NEG   | O_NEG, A_NEG                                                     |
 * | A_POS   | O_NEG, O_POS, A_NEG, A_POS                                       |
 * | B_NEG   | O_NEG, B_NEG                                                     |
 * | B_POS   | O_NEG, O_POS, B_NEG, B_POS                                       |
 * | AB_NEG  | O_NEG, A_NEG, B_NEG, AB_NEG                                      |
 * | AB_POS  | O_NEG, O_POS, A_NEG, A_POS, B_NEG, B_POS, AB_NEG, AB_POS (hepsi) |
 */
export const COMPATIBILITY: CompatibilityMatrix = Object.freeze({
  O_NEG: Object.freeze(["O_NEG"] as const),
  O_POS: Object.freeze(["O_NEG", "O_POS"] as const),
  A_NEG: Object.freeze(["O_NEG", "A_NEG"] as const),
  A_POS: Object.freeze(["O_NEG", "O_POS", "A_NEG", "A_POS"] as const),
  B_NEG: Object.freeze(["O_NEG", "B_NEG"] as const),
  B_POS: Object.freeze(["O_NEG", "O_POS", "B_NEG", "B_POS"] as const),
  AB_NEG: Object.freeze(["O_NEG", "A_NEG", "B_NEG", "AB_NEG"] as const),
  AB_POS: Object.freeze([
    "O_NEG",
    "O_POS",
    "A_NEG",
    "A_POS",
    "B_NEG",
    "B_POS",
    "AB_NEG",
    "AB_POS",
  ] as const),
});

/**
 * Verilen kan grubunun geçerli olup olmadığını doğrulayan TypeScript Type Guard.
 *
 * @param bloodType - Kontrol edilecek değer
 * @returns bloodType geçerli bir kan grubuysa true, aksi halde false
 */
export function isValidBloodType(bloodType: unknown): bloodType is BloodType {
  return typeof bloodType === "string" && (BLOOD_TYPES as readonly string[]).includes(bloodType);
}

/**
 * Alıcı (hasta) kan grubuna göre kan verebilecek uyumlu bağışçı kan gruplarının dizisini döner.
 *
 * @param recipientType - Alıcının kan grubu ('A_POS', 'O_NEG', 'AB_POS' vb.)
 * @returns Uyumlu bağışçı kan grupları dizisi (klonlanmış dizi)
 * @throws {TypeError} String olmayan parametre girilirse
 * @throws {Error} Geçersiz veya tanımsız bir kan grubu verildiğinde
 *
 * @example
 * getCompatibleDonorTypes('A_NEG'); // ['O_NEG', 'A_NEG']
 * getCompatibleDonorTypes('O_NEG'); // ['O_NEG']
 * getCompatibleDonorTypes('AB_POS'); // ['O_NEG', 'O_POS', 'A_NEG', 'A_POS', 'B_NEG', 'B_POS', 'AB_NEG', 'AB_POS']
 */
export function getCompatibleDonorTypes(recipientType: BloodType): BloodType[] {
  if (typeof recipientType !== "string") {
    throw new TypeError(
      `Kan grubu metin (string) olmalıdır. Alınan: ${recipientType === null ? "null" : typeof recipientType}`,
    );
  }

  const donors = COMPATIBILITY[recipientType as BloodType];
  if (!donors) {
    throw new Error(
      `Geçersiz kan grubu: "${recipientType}". Desteklenen kan grupları: ${BLOOD_TYPES.join(", ")}`,
    );
  }

  // Dışarıdan gelen işlemlerin matrisi değiştirmesini önlemek için kopya dizi dönüyoruz
  return [...donors];
}

/**
 * İki kan grubu arasındaki uyumluluğu doğrudan sorgulayan yardımcı fonksiyon.
 *
 * @param recipientType - Alıcı kan grubu
 * @param donorType - Bağışçı kan grubu
 * @returns Bağışçı alıcıya kan verebiliyorsa true, aksi halde false
 */
export function isBloodTypeCompatible(recipientType: BloodType, donorType: BloodType): boolean {
  const compatibleDonors = getCompatibleDonorTypes(recipientType);
  return compatibleDonors.includes(donorType);
}
