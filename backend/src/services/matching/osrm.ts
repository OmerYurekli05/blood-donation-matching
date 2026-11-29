import type { RouteResponse } from "@bdm/shared";
import { calculateScore } from "./scoring.ts";
import type { BloodType, Coordinates, DonorCandidate, MatchItem } from "./types.ts";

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

export async function getRoute(
  from: Coordinates,
  to: Coordinates,
  options?: Partial<RoadDistanceOptions>,
): Promise<RouteResponse["route"]> {
  try {
    const baseUrl = (options?.baseUrl ?? "https://router.project-osrm.org").replace(/\/+$/, "");
    const points = `${from.longitude},${from.latitude};${to.longitude},${to.latitude}`;
    const url = `${baseUrl}/route/v1/driving/${points}?overview=full&geometries=geojson`;
    const response = await (options?.fetchFn ?? fetch)(url, {
      signal: AbortSignal.timeout(options?.timeoutMs ?? OSRM_TIMEOUT_MS),
    });
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as {
      code?: string;
      routes?: { distance: number; duration: number; geometry?: { coordinates?: unknown } }[];
    };
    const route = data.routes?.[0];
    const pointsFromOsrm = route?.geometry?.coordinates;
    if (
      data.code !== "Ok" ||
      !route ||
      !Number.isFinite(route.distance) ||
      route.distance < 0 ||
      !Number.isFinite(route.duration) ||
      route.duration < 0 ||
      !Array.isArray(pointsFromOsrm) ||
      pointsFromOsrm.length < 2
    ) {
      return null;
    }
    const coordinates: [number, number][] = [];
    for (const point of pointsFromOsrm) {
      if (!Array.isArray(point) || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) {
        return null;
      }
      coordinates.push([point[1], point[0]]);
    }
    return {
      coordinates,
      distanceKm: Math.round(route.distance / 100) / 10,
      durationMin: Math.round(route.duration / 60),
    };
  } catch {
    return null;
  }
}

export interface MatchWithRoad<T = DonorCandidate> {
  score: number;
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
 * Yol mesafesi bulunan adayların puanını günceller.
 * OSRM'ye gönderilen ilk grup kendi içinde yeniden sıralanır.
 */
export function applyRoadDistances<T extends Pick<DonorCandidate, "bloodType" | "responseRate">>(
  matches: readonly MatchItem<T>[],
  roads: readonly (RoadDistance | null)[],
  patientBloodType: BloodType,
  maxRadiusKm: number,
): MatchWithRoad<T>[] {
  const limit = Math.min(matches.length, roads.length, OSRM_CANDIDATE_LIMIT);
  const enriched = matches.map((match, index): MatchWithRoad<T> => {
    const road = index < limit ? roads[index] : null;
    return {
      ...match,
      roadDistanceKm: road?.distanceKm ?? null,
      roadDurationMin: road?.durationMin ?? null,
      distanceSource: road ? "osrm" : "haversine",
      score: road
        ? calculateScore({
            distanceKm: road.distanceKm,
            maxRadiusKm,
            exactMatch: match.donor.bloodType === patientBloodType,
            responseRate: match.donor.responseRate,
          })
        : match.score,
    };
  });

  const head = enriched
    .slice(0, limit)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (a.roadDistanceKm ?? a.distanceKm) - (b.roadDistanceKm ?? b.distanceKm),
    );
  return [...head, ...enriched.slice(limit)].map((match, index) => ({
    ...match,
    rank: index + 1,
  }));
}
