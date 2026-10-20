/**
 * Haversine Mesafe Hesaplama Modülü (M2 Görevi)
 *
 * İki coğrafi koordinat ({ latitude, longitude }) arasındaki büyük daire mesafesini (kuş uçuşu)
 * Haversine formülü kullanarak kilometre (km) cinsinden hesaplar.
 *
 * M4 (findMatches) gereksinimi için doğrudan { latitude, longitude } nesneleri
 * ile çalışan sadeleştirilmiş arayüze sahiptir.
 *
 * Formül:
 * R = 6371 km (Dünya'nın ortalama yarıçapı)
 * Δφ = φ2 - φ1 (enlem farkı radyan)
 * Δλ = λ2 - λ1 (boylam farkı radyan)
 * a = sin²(Δφ / 2) + cos(φ1) · cos(φ2) · sin²(Δλ / 2)
 * c = 2 · atan2(√a, √(1 − a))
 * d = R · c
 *
 * Doğrulama referansı (docs/GOREV_DAGILIMI.md):
 * Adana merkez (36.9914, 35.3308) ile Mersin merkez (36.8121, 34.6415) arası
 * kuş uçuşu ~64,5 km çıkmalıdır.
 */

import type { CoordinatePoint, Coordinates, DistanceOptions } from "./types.ts";

export type { Coordinates, CoordinatePoint, DistanceOptions };

/**
 * Dünya'nın ortalama yarıçapı (kilometre)
 */
export const EARTH_RADIUS_KM = 6371;

/**
 * Dereceyi radyana dönüştürür.
 *
 * @param degrees - Derece cinsinden açı
 * @returns Radyan cinsinden açı
 */
export function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Koordinat değerlerinin geçerli ve izin verilen coğrafi aralıkta olup olmadığını doğrular.
 *
 * @param lat - Enlem (-90 ile +90 arası)
 * @param lon - Boylam (-180 ile +180 arası)
 * @param pointName - Hata mesajı için nokta adı ('Nokta 1', 'Nokta 2' vb.)
 * @throws {TypeError} Değer sayı veya sonlu değilse
 * @throws {RangeError} Değer izin verilen aralık dışında ise
 */
export function validateCoordinates(
  lat: unknown,
  lon: unknown,
  pointName: string = "Koordinat",
): asserts lat is number {
  if (typeof lat !== "number" || !Number.isFinite(lat)) {
    throw new TypeError(`${pointName} enlem (latitude) geçerli bir sayı olmalıdır. Alınan: ${lat}`);
  }
  if (typeof lon !== "number" || !Number.isFinite(lon)) {
    throw new TypeError(
      `${pointName} boylam (longitude) geçerli bir sayı olmalıdır. Alınan: ${lon}`,
    );
  }

  if (lat < -90 || lat > 90) {
    throw new RangeError(`${pointName} enlem -90 ile 90 arasında olmalıdır. Alınan: ${lat}`);
  }
  if (lon < -180 || lon > 180) {
    throw new RangeError(`${pointName} boylam -180 ile 180 arasında olmalıdır. Alınan: ${lon}`);
  }
}

/**
 * İki coğrafi nokta arasındaki mesafeyi kilometre (km) cinsinden hesaplar.
 *
 * M4 (findMatches) için başlangıç ve hedef noktalarını doğrudan
 * `{ latitude, longitude }` koordinat nesneleri olarak kabul eder.
 *
 * @param point1 - Başlangıç noktası ({ latitude, longitude })
 * @param point2 - Hedef noktası ({ latitude, longitude })
 * @param options - İsteğe bağlı seçenekler ({ decimals: 1 } gibi)
 * @returns Kilometre (km) cinsinden mesafe
 *
 * @example
 * const adana = { latitude: 36.9914, longitude: 35.3308 };
 * const mersin = { latitude: 36.8121, longitude: 34.6415 };
 * calculateDistance(adana, mersin, { decimals: 1 }); // 64.5
 */
export function calculateDistance(
  point1: Coordinates,
  point2: Coordinates,
  options?: DistanceOptions,
): number {
  if (!point1 || typeof point1 !== "object") {
    throw new TypeError("Nokta 1 bir koordinat nesnesi ({ latitude, longitude }) olmalıdır.");
  }
  if (!point2 || typeof point2 !== "object") {
    throw new TypeError("Nokta 2 bir koordinat nesnesi ({ latitude, longitude }) olmalıdır.");
  }

  validateCoordinates(point1.latitude, point1.longitude, "Nokta 1");
  validateCoordinates(point2.latitude, point2.longitude, "Nokta 2");

  const { latitude: lat1, longitude: lon1 } = point1;
  const { latitude: lat2, longitude: lon2 } = point2;

  // Aynı nokta ise mesafe 0
  if (lat1 === lat2 && lon1 === lon2) {
    return 0;
  }

  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);
  const deltaPhi = toRadians(lat2 - lat1);
  const deltaLambda = toRadians(lon2 - lon1);

  // Haversine formülü
  const sinHalfDeltaPhi = Math.sin(deltaPhi / 2);
  const sinHalfDeltaLambda = Math.sin(deltaLambda / 2);

  const a =
    sinHalfDeltaPhi * sinHalfDeltaPhi +
    Math.cos(phi1) * Math.cos(phi2) * sinHalfDeltaLambda * sinHalfDeltaLambda;

  // Sayısal hassasiyet nedeniyle a'nın 0 ile 1 aralığında kalmasını sağla
  const clampedA = Math.min(1, Math.max(0, a));
  const c = 2 * Math.atan2(Math.sqrt(clampedA), Math.sqrt(1 - clampedA));

  const distance = EARTH_RADIUS_KM * c;

  if (typeof options?.decimals === "number" && options.decimals >= 0) {
    const factor = 10 ** options.decimals;
    return Math.round(distance * factor) / factor;
  }

  return distance;
}

/**
 * calculateDistance fonksiyonunun takma adı (alias)
 */
export const haversineDistance = calculateDistance;
