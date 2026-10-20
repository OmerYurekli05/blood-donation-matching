/**
 * Haversine Mesafe Hesaplama Modülü (M2 Görevi)
 *
 * İki coğrafi koordinat (enlem ve boylam) arasındaki büyük daire mesafesini (kuş uçuşu)
 * Haversine formülü kullanarak kilometre (km) cinsinden hesaplar.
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

import type {
  CoordinatePoint,
  CoordinatesFull,
  CoordinatesLatLng,
  CoordinatesLatLon,
  DistanceOptions
} from './types';

export type {
  CoordinatePoint,
  CoordinatesFull,
  CoordinatesLatLng,
  CoordinatesLatLon,
  DistanceOptions
};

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
  pointName: string = 'Koordinat'
): asserts lat is number {
  if (typeof lat !== 'number' || !Number.isFinite(lat)) {
    throw new TypeError(
      `${pointName} enlem (latitude) geçerli bir sayı olmalıdır. Alınan: ${lat}`
    );
  }
  if (typeof lon !== 'number' || !Number.isFinite(lon)) {
    throw new TypeError(
      `${pointName} boylam (longitude) geçerli bir sayı olmalıdır. Alınan: ${lon}`
    );
  }

  if (lat < -90 || lat > 90) {
    throw new RangeError(
      `${pointName} enlem -90 ile 90 arasında olmalıdır. Alınan: ${lat}`
    );
  }
  if (lon < -180 || lon > 180) {
    throw new RangeError(
      `${pointName} boylam -180 ile 180 arasında olmalıdır. Alınan: ${lon}`
    );
  }
}

/**
 * Gelen argümanları ayrıştırarak standart [lat, lon] ikilisine dönüştürür.
 * Nesne formatlarını ({lat, lon}, {lat, lng}, {latitude, longitude}) da kabul eder.
 */
function extractCoordinate(
  first: unknown,
  second: unknown,
  pointName: string
): [number, number] {
  if (first && typeof first === 'object') {
    const obj = first as Record<string, unknown>;
    const lat = obj.latitude ?? obj.lat;
    const lon = obj.longitude ?? obj.lng ?? obj.lon;
    validateCoordinates(lat, lon, pointName);
    return [lat as number, lon as number];
  }

  validateCoordinates(first, second, pointName);
  return [first as number, second as number];
}

/**
 * İki nokta arasındaki mesafeyi kilometre (km) cinsinden hesaplar.
 *
 * Çağrı yöntemleri (Overloads):
 * 1) calculateDistance(point1, point2, options?)
 * 2) calculateDistance(lat1, lon1, lat2, lon2, options?)
 */
export function calculateDistance(
  point1: CoordinatePoint,
  point2: CoordinatePoint,
  options?: DistanceOptions
): number;
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  options?: DistanceOptions
): number;
export function calculateDistance(
  arg1: number | CoordinatePoint,
  arg2?: number | CoordinatePoint,
  arg3?: number | DistanceOptions,
  arg4?: number,
  arg5?: DistanceOptions
): number {
  let lat1: number;
  let lon1: number;
  let lat2: number;
  let lon2: number;
  let options: DistanceOptions | undefined;

  if (arg1 && typeof arg1 === 'object') {
    // Nesne formatı: calculateDistance(point1, point2, options?)
    [lat1, lon1] = extractCoordinate(arg1, undefined, 'Nokta 1');
    [lat2, lon2] = extractCoordinate(arg2, undefined, 'Nokta 2');
    options = arg3 && typeof arg3 === 'object' ? (arg3 as DistanceOptions) : undefined;
  } else {
    // Sayısal format: calculateDistance(lat1, lon1, lat2, lon2, options?)
    [lat1, lon1] = extractCoordinate(arg1, arg2, 'Nokta 1');
    [lat2, lon2] = extractCoordinate(arg3, arg4, 'Nokta 2');
    options = arg5 && typeof arg5 === 'object' ? arg5 : undefined;
  }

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

  if (typeof options?.decimals === 'number' && options.decimals >= 0) {
    const factor = 10 ** options.decimals;
    return Math.round(distance * factor) / factor;
  }

  return distance;
}

/**
 * calculateDistance fonksiyonunun takma adı (alias)
 */
export const haversineDistance = calculateDistance;
