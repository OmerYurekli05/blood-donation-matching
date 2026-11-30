/**
 * Ağırlıklı Puanlama Modülü (X2 Görevi)
 *
 * Eşleşen bağışçıları sadece mesafeye göre değil, kan grubu tam uyumu ve geçmiş yanıt oranını
 * da hesaba katarak derecelendiren saf (pure) fonksiyonlar.
 *
 * Formül (CLAUDE.md & Issue #52):
 * skor = 0.60 * (1 - min(d / Rmax, 1)) + 0.25 * (exactMatch ? 1 : 0) + 0.15 * responseRate
 *
 * Gerekçeler:
 * - 0.60 Mesafe: Acil durumlarda hastaneye yakınlık en önemli faktördür.
 * - 0.25 Tam Grup Uyumu: Hastayla aynı kan grubundaki bağışçıları önceliklendirerek,
 *   nadir bulunan evrensel verici 0 Rh- kanının gereksiz yere tüketilmesini önler.
 * - 0.15 Yanıt Oranı: Geçmişte gelen talepleri daha yüksek oranda kabul eden bağışçıları
 *   önceliklendirerek yanıt alma olasılığını artırır (geçmişi olmayan için varsayılan 0.5).
 */

export const WEIGHT_DISTANCE = 0.6;
export const WEIGHT_EXACT_MATCH = 0.25;
export const WEIGHT_RESPONSE_RATE = 0.15;
export const DEFAULT_RESPONSE_RATE = 0.5;

export interface ScoreParams {
  distanceKm: number;
  maxRadiusKm: number;
  exactMatch: boolean;
  responseRate?: number;
}

/**
 * Verilen parametrelere göre bağışçının ağırlıklı eşleşme puanını (0.000 - 1.000) hesaplar.
 * Sonuç 3 ondalık basamağa yuvarlanır.
 *
 * @param params - Mesafe, arama yarıçapı, tam grup uyumu ve yanıt oranı
 * @returns 3 ondalık basamaklı sayısal skor (örn: 0.745)
 */
export function calculateScore(params: ScoreParams): number {
  const { distanceKm, maxRadiusKm, exactMatch, responseRate = DEFAULT_RESPONSE_RATE } = params;

  const validDistance = Math.max(0, distanceKm);
  const validRadius = Math.max(1, maxRadiusKm);
  const distanceRatio = Math.min(validDistance / validRadius, 1);

  const distanceComponent = WEIGHT_DISTANCE * (1 - distanceRatio);
  const exactMatchComponent = WEIGHT_EXACT_MATCH * (exactMatch ? 1 : 0);

  const validResponseRate = Math.min(1, Math.max(0, responseRate));
  const responseRateComponent = WEIGHT_RESPONSE_RATE * validResponseRate;

  const rawScore = distanceComponent + exactMatchComponent + responseRateComponent;
  return Number(rawScore.toFixed(3));
}
