import type { Coordinates, DonorCandidate } from "./types.ts";

export type { Coordinates };

export const OSRM_TIMEOUT_MS = 3000;
export const OSRM_CANDIDATE_LIMIT = 5;

export interface RoadDistance {
  distanceKm: number;
  durationMin: number;
}

export interface RoadDistanceOptions {
  baseUrl: string;
  timeoutMs?: number;
  fetchFn?: typeof fetch;
}

export interface MatchWithRoad<T = DonorCandidate> {
  rank: number;
  distanceKm: number;
  roadDistanceKm: number | null;
  roadDurationMin: number | null;
  distanceSource: "osrm" | "haversine";
  donor: T;
}

interface OsrmTableResponse {
  code: string;
  distances?: (number | null)[][];
  durations?: (number | null)[][];
}

/**
 * OSRM Table servisine tek bir GET isteği atarak başlangıç noktasından
 * tüm hedef koordinatlara olan yol mesafesi ve süresini alır.
 *
 * Hiçbir durumda hata fırlatmaz; hata veya zaman aşımında dizi elemanları null döner.
 */
export async function getRoadDistances(
  origin: Coordinates,
  destinations: readonly Coordinates[],
  options: RoadDistanceOptions,
): Promise<(RoadDistance | null)[]> {
  if (destinations.length === 0) {
    return [];
  }

  const nullResults: (RoadDistance | null)[] = destinations.map(() => null);

  try {
    const cleanBaseUrl = options.baseUrl.replace(/\/+$/, "");
    const coordsList = [origin, ...destinations]
      .map((c) => `${c.longitude},${c.latitude}`)
      .join(";");

    const url = `${cleanBaseUrl}/table/v1/driving/${coordsList}?sources=0&annotations=distance,duration`;
    const fetchFunc = options.fetchFn ?? fetch;
    const timeoutMs = options.timeoutMs ?? OSRM_TIMEOUT_MS;

    const response = await fetchFunc(url, {
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      return nullResults;
    }

    const data = (await response.json()) as OsrmTableResponse;
    if (data.code !== "Ok" || !data.distances?.[0] || !data.durations?.[0]) {
      return nullResults;
    }

    const rowDistances = data.distances[0];
    const rowDurations = data.durations[0];

    return destinations.map((_, i) => {
      // index 0 origin'in kendisidir; hedefler index 1'den başlar
      const distMeters = rowDistances[i + 1];
      const durSeconds = rowDurations[i + 1];

      if (
        distMeters === null ||
        distMeters === undefined ||
        durSeconds === null ||
        durSeconds === undefined ||
        !Number.isFinite(distMeters) ||
        !Number.isFinite(durSeconds)
      ) {
        return null;
      }

      const distanceKm = Math.round((distMeters / 1000) * 100) / 100;
      const durationMin = Math.max(1, Math.round(durSeconds / 60));

      return {
        distanceKm,
        durationMin,
      };
    });
  } catch {
    return nullResults;
  }
}

/**
 * Haversine sırasındaki eşleşmeleri, OSRM'den gelen yol mesafelerine göre günceller.
 * İlk roads.length eşleşme kendi içinde kullanılan mesafeye (yol varsa yol, yoksa Haversine)
 * göre artan sıralanır; kalanlar orijinal Haversine sırasında kalır.
 * rank 1'den yeniden verilir.
 */
export function applyRoadDistances<T>(
  matches: readonly { distanceKm: number; donor: T }[],
  roads: readonly (RoadDistance | null)[],
): MatchWithRoad<T>[] {
  const k = Math.min(matches.length, roads.length);

  const headWithMeta = matches.slice(0, k).map((match, i) => {
    const road = roads[i];
    if (road !== null && road !== undefined) {
      return {
        donor: match.donor,
        distanceKm: match.distanceKm,
        roadDistanceKm: road.distanceKm,
        roadDurationMin: road.durationMin,
        distanceSource: "osrm" as const,
        effectiveDistance: road.distanceKm,
      };
    }
    return {
      donor: match.donor,
      distanceKm: match.distanceKm,
      roadDistanceKm: null,
      roadDurationMin: null,
      distanceSource: "haversine" as const,
      effectiveDistance: match.distanceKm,
    };
  });

  // İlk k adayı kullanılan mesafeye göre artan sırala (stabil sıralama)
  headWithMeta.sort((a, b) => a.effectiveDistance - b.effectiveDistance);

  const tailWithMeta = matches.slice(k).map((match) => ({
    donor: match.donor,
    distanceKm: match.distanceKm,
    roadDistanceKm: null,
    roadDurationMin: null,
    distanceSource: "haversine" as const,
    effectiveDistance: match.distanceKm,
  }));

  return [...headWithMeta, ...tailWithMeta].map((item, index) => ({
    rank: index + 1,
    distanceKm: item.distanceKm,
    roadDistanceKm: item.roadDistanceKm,
    roadDurationMin: item.roadDurationMin,
    distanceSource: item.distanceSource,
    donor: item.donor,
  }));
}
