/**
 * OSRM yol mesafesi (M5)
 *
 * Haversine ile süzülüp sıralanan adaylardan en yakın birkaçı için OSRM'in "table" servisinden
 * gerçek yol mesafesi ve sürüş süresi alınır. Tek istekte bütün adaylar sorulur.
 * OSRM zaman aşımına uğrarsa, hata verirse ya da bir aday için rota bulamazsa o aday için
 * null döner; çağıran Haversine değerini kullanır. Talep OSRM yüzünden hiçbir zaman başarısız olmaz.
 *
 * Servis: https://project-osrm.org/docs/v5.24.0/api/#table-service
 */

import type { Coordinates } from "./types.ts";

export interface RoadDistance {
  distanceKm: number;
  durationMin: number;
}

export interface RoadDistanceOptions {
  baseUrl: string;
  timeoutMs?: number;
  fetchFn?: typeof fetch;
}

interface OsrmTableResponse {
  code: string;
  distances?: (number | null)[][];
  durations?: (number | null)[][];
}

export const OSRM_TIMEOUT_MS = 3000;
// Yol mesafesi yalnızca en yakın bu kadar aday için sorulur (CLAUDE.md, docs/API.md).
export const OSRM_CANDIDATE_LIMIT = 5;

export interface RankedRoadMatch<T> {
  rank: number;
  distanceKm: number;
  roadDistanceKm: number | null;
  roadDurationMin: number | null;
  distanceSource: "osrm" | "haversine";
  donor: T;
}

/**
 * Haversine sırasındaki eşleşmelere yol mesafelerini ekler ve sırayı yeniler.
 * roads[i], matches[i] içindir (en yakın OSRM_CANDIDATE_LIMIT aday). Bu adaylar kendi içinde
 * kullanılan mesafeye (yol varsa yol, yoksa Haversine) göre sıralanır; geri kalanlar Haversine
 * sırasında kalır. rank 1'den yeniden verilir.
 */
export function applyRoadDistances<T>(
  matches: readonly { distanceKm: number; donor: T }[],
  roads: readonly (RoadDistance | null)[],
): RankedRoadMatch<T>[] {
  const withRoad = matches.map((m, i) => {
    const road = roads[i] ?? null;
    return {
      distanceKm: m.distanceKm,
      roadDistanceKm: road?.distanceKm ?? null,
      roadDurationMin: road?.durationMin ?? null,
      distanceSource: road ? ("osrm" as const) : ("haversine" as const),
      donor: m.donor,
    };
  });

  const head = withRoad
    .slice(0, roads.length)
    .sort((a, b) => (a.roadDistanceKm ?? a.distanceKm) - (b.roadDistanceKm ?? b.distanceKm));
  const tail = withRoad.slice(roads.length);

  return [...head, ...tail].map((m, i) => ({ rank: i + 1, ...m }));
}

// OSRM koordinatları "boylam,enlem" sırasıyla ister.
function toOsrmPoint({ latitude, longitude }: Coordinates): string {
  return `${longitude},${latitude}`;
}

/**
 * Başlangıç noktasından her hedefe araçla yol mesafesini (km) ve süresini (dk) döner.
 * Sonuç dizisi hedeflerle aynı sıradadır; alınamayan hedef için null.
 */
export async function getRoadDistances(
  origin: Coordinates,
  destinations: readonly Coordinates[],
  { baseUrl, timeoutMs = OSRM_TIMEOUT_MS, fetchFn = fetch }: RoadDistanceOptions,
): Promise<(RoadDistance | null)[]> {
  const none = destinations.map(() => null);
  if (destinations.length === 0) {
    return none;
  }

  const points = [origin, ...destinations].map(toOsrmPoint).join(";");
  const url = `${baseUrl.replace(/\/$/, "")}/table/v1/driving/${points}?sources=0&annotations=distance,duration`;

  try {
    const res = await fetchFn(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) {
      return none;
    }
    const body = (await res.json()) as OsrmTableResponse;
    const distances = body.distances?.[0];
    const durations = body.durations?.[0];
    if (body.code !== "Ok" || !distances || !durations) {
      return none;
    }

    // İlk sütun başlangıcın kendisine olan mesafedir (0); hedefler 1'den başlar.
    return destinations.map((_, i) => {
      const meters = distances[i + 1];
      const seconds = durations[i + 1];
      if (typeof meters !== "number" || typeof seconds !== "number") {
        return null;
      }
      return {
        distanceKm: Math.round(meters / 10) / 100,
        durationMin: Math.max(1, Math.round(seconds / 60)),
      };
    });
  } catch {
    // Zaman aşımı, ağ hatası ya da bozuk yanıt: Haversine'e düşülür.
    return none;
  }
}
