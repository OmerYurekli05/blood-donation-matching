// Gizlilik kuralları (B12): Kişisel verilerin korunması ve gizlilik.
// Talep edene, bağışçı kabul etmeden önce tam konum gösterilmez; konum ~500 m'ye yuvarlanır.
// Telefon numarası yalnızca kabulden sonra paylaşılır; e-posta hiçbir durumda paylaşılmaz.

export const COORDINATE_STEP_DEG = 0.005; // Enlemde ~555 metre

/**
 * Koordinatı verilen adım büyüklüğüne göre yuvarlar.
 * IEEE-754 kayan nokta hassasiyet hatalarını önlemek için toFixed(4) kullanılır.
 */
export function roundCoordinate(value: number, stepDeg: number = COORDINATE_STEP_DEG): number {
  return Number((Math.round(value / stepDeg) * stepDeg).toFixed(4));
}

/**
 * Bağışçının konumunu yaklaşık ~500 m hassasiyetle maskeler (yuvarlar).
 */
export function maskLocation(loc: { latitude: number; longitude: number }): {
  latitude: number;
  longitude: number;
} {
  return {
    latitude: roundCoordinate(loc.latitude),
    longitude: roundCoordinate(loc.longitude),
  };
}
