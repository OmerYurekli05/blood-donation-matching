import { calculateScore } from "../src/services/matching/scoring.ts";
import { describe, expect, it, vi } from "vitest";
import {
  applyRoadDistances,
  getRoadDistances,
  getRoute,
  type Coordinates,
} from "../src/services/matching/osrm.ts";

describe("OSRM Service (M5)", () => {
  const origin: Coordinates = { latitude: 37.0602, longitude: 35.3597 };
  const dest1: Coordinates = { latitude: 37.05, longitude: 35.36 };
  const dest2: Coordinates = { latitude: 37.04, longitude: 35.37 };

  describe("getRoute", () => {
    it("GeoJSON koordinat sırasını çevirir ve mesafe ile süreyi yuvarlar", async () => {
      const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(
        Response.json({
          code: "Ok",
          routes: [
            {
              distance: 1837,
              duration: 245,
              geometry: {
                coordinates: [
                  [35.3597, 37.0602],
                  [35.36, 37.05],
                ],
              },
            },
          ],
        }),
      );
      await expect(
        getRoute(origin, dest1, { baseUrl: "https://osrm.test/", fetchFn }),
      ).resolves.toEqual({
        coordinates: [
          [37.0602, 35.3597],
          [37.05, 35.36],
        ],
        distanceKm: 1.8,
        durationMin: 4,
      });
      expect(fetchFn).toHaveBeenCalledWith(
        "https://osrm.test/route/v1/driving/35.3597,37.0602;35.36,37.05?overview=full&geometries=geojson",
        { signal: expect.any(AbortSignal) },
      );
    });

    it("OSRM rota bulamazsa veya istek zaman aşımına uğrarsa null döner", async () => {
      const fetchFn = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(Response.json({ code: "NoRoute" }))
        .mockRejectedValueOnce(new DOMException("Timeout", "TimeoutError"));
      await expect(getRoute(origin, dest1, { fetchFn })).resolves.toBeNull();
      await expect(getRoute(origin, dest1, { fetchFn })).resolves.toBeNull();
    });
  });

  describe("getRoadDistances", () => {
    it("istek adresi doğru oluşturulur: tek istek, boylam,enlem sırası, sources=0, trailing slash temizleme, signal", async () => {
      let calledUrl = "";
      let hasSignal = false;

      const mockFetch: typeof fetch = vi.fn().mockImplementation(async (url, init) => {
        calledUrl = String(url);
        hasSignal = Boolean(init?.signal);
        return {
          ok: true,
          json: async () => ({
            code: "Ok",
            distances: [[0, 9521.6, 4200]],
            durations: [[0, 669.9, 300]],
          }),
        } as unknown as Response;
      });

      const res = await getRoadDistances(origin, [dest1, dest2], {
        baseUrl: "https://router.project-osrm.org///",
        fetchFn: mockFetch,
      });

      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(calledUrl).toBe(
        "https://router.project-osrm.org/table/v1/driving/35.3597,37.0602;35.36,37.05;35.37,37.04?sources=0&annotations=distance,duration",
      );
      expect(hasSignal).toBe(true);
      expect(res).toHaveLength(2);
    });

    it("metre -> km ve saniye -> dakika dönüşümü doğru yapılır, süre en az 1 dakikadır", async () => {
      const mockFetch: typeof fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          code: "Ok",
          // 9521.6m -> 9.52km, 669.9s -> 11 dk
          // 400m -> 0.4km, 20s -> 1 dk (en az 1)
          distances: [[0, 9521.6, 400]],
          durations: [[0, 669.9, 20]],
        }),
      } as unknown as Response);

      const res = await getRoadDistances(origin, [dest1, dest2], {
        baseUrl: "https://router.project-osrm.org",
        fetchFn: mockFetch,
      });

      expect(res).toEqual([
        { distanceKm: 9.52, durationMin: 11 },
        { distanceKm: 0.4, durationMin: 1 },
      ]);
    });

    it("bir hedefin rotası yoksa (null) yalnızca o hedef null döner", async () => {
      const mockFetch: typeof fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          code: "Ok",
          distances: [[0, 5000, null]],
          durations: [[0, 300, null]],
        }),
      } as unknown as Response);

      const res = await getRoadDistances(origin, [dest1, dest2], {
        baseUrl: "https://router.project-osrm.org",
        fetchFn: mockFetch,
      });

      expect(res).toEqual([{ distanceKm: 5, durationMin: 5 }, null]);
    });

    it("HTTP hatasında tüm elemanlar null döner ve hata fırlatmaz", async () => {
      const mockFetch: typeof fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      } as unknown as Response);

      const res = await getRoadDistances(origin, [dest1, dest2], {
        baseUrl: "https://router.project-osrm.org",
        fetchFn: mockFetch,
      });

      expect(res).toEqual([null, null]);
    });

    it("code 'InvalidQuery' veya eksik tabloda tüm elemanlar null döner", async () => {
      const mockFetch: typeof fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          code: "InvalidQuery",
        }),
      } as unknown as Response);

      const res = await getRoadDistances(origin, [dest1, dest2], {
        baseUrl: "https://router.project-osrm.org",
        fetchFn: mockFetch,
      });

      expect(res).toEqual([null, null]);
    });

    it("fetch hata fırlatırsa tüm elemanlar null döner", async () => {
      const mockFetch: typeof fetch = vi.fn().mockRejectedValue(new Error("Network offline"));

      const res = await getRoadDistances(origin, [dest1, dest2], {
        baseUrl: "https://router.project-osrm.org",
        fetchFn: mockFetch,
      });

      expect(res).toEqual([null, null]);
    });

    it("zaman aşımında null döner ve kısa sürede tamamlanır", async () => {
      const mockFetch: typeof fetch = vi.fn().mockImplementation(async (_, init) => {
        return new Promise((_, reject) => {
          if (init?.signal) {
            init.signal.addEventListener("abort", () => {
              reject(new DOMException("The operation was aborted", "TimeoutError"));
            });
          }
        });
      });

      const start = Date.now();
      const res = await getRoadDistances(origin, [dest1, dest2], {
        baseUrl: "https://router.project-osrm.org",
        timeoutMs: 50,
        fetchFn: mockFetch,
      });
      const duration = Date.now() - start;

      expect(res).toEqual([null, null]);
      expect(duration).toBeLessThan(1000);
    });

    it("boş hedef listesi verildiğinde istek atmadan boş dizi döner", async () => {
      const mockFetch = vi.fn();

      const res = await getRoadDistances(origin, [], {
        baseUrl: "https://router.project-osrm.org",
        fetchFn: mockFetch as unknown as typeof fetch,
      });

      expect(mockFetch).not.toHaveBeenCalled();
      expect(res).toEqual([]);
    });
  });

  describe("applyRoadDistances", () => {
    const donorA = { id: "a", name: "Donor A" };
    const donorB = { id: "b", name: "Donor B" };
    const donorC = { id: "c", name: "Donor C" };
    const donorD = { id: "d", name: "Donor D" };
    const match = (donor: typeof donorA, distanceKm: number, exactMatch = false) => ({
      rank: 0,
      donor: { ...donor, bloodType: exactMatch ? ("A_POS" as const) : ("O_NEG" as const) },
      distanceKm,
      distanceSource: "haversine" as const,
      score: calculateScore({ distanceKm, maxRadiusKm: 10, exactMatch }),
    });

    it("yeniden sıralama ve rank: yol mesafesine göre sıralanır, kalanlar Haversine sırasında kalır", () => {
      // Örnek: Haversine sırası a(1), b(2), c(3), d(4); yollar a=6, b=2.5, c=3 -> sonuç b, c, a, d
      const matches = [match(donorA, 1), match(donorB, 2), match(donorC, 3), match(donorD, 4)];

      const roads = [
        { distanceKm: 6, durationMin: 10 },
        { distanceKm: 2.5, durationMin: 5 },
        { distanceKm: 3, durationMin: 6 },
      ];

      const result = applyRoadDistances(matches, roads, "A_POS", 10);

      expect(result).toHaveLength(4);

      // Sıralama b (2.5), c (3), a (6), d (4 - Haversine)
      expect(result[0]).toMatchObject({
        rank: 1,
        donor: donorB,
        distanceKm: 2,
        roadDistanceKm: 2.5,
        roadDurationMin: 5,
        distanceSource: "osrm",
      });
      expect(result[1]).toMatchObject({
        rank: 2,
        donor: donorC,
        distanceKm: 3,
        roadDistanceKm: 3,
        roadDurationMin: 6,
        distanceSource: "osrm",
      });
      expect(result[2]).toMatchObject({
        rank: 3,
        donor: donorA,
        distanceKm: 1,
        roadDistanceKm: 6,
        roadDurationMin: 10,
        distanceSource: "osrm",
      });
      expect(result[3]).toMatchObject({
        rank: 4,
        donor: donorD,
        distanceKm: 4,
        roadDistanceKm: null,
        roadDurationMin: null,
        distanceSource: "haversine",
      });
    });

    it("yol mesafesiyle puanı günceller ve tam kan grubu uyumunu hesaba katar", () => {
      const result = applyRoadDistances(
        [match(donorA, 1, true), match(donorB, 2)],
        [
          { distanceKm: 5, durationMin: 10 },
          { distanceKm: 2, durationMin: 5 },
        ],
        "A_POS",
        10,
      );

      expect(result.map(({ donor, score }) => [donor.id, score])).toEqual([
        ["a", 0.625],
        ["b", 0.555],
      ]);
    });

    it("yol gelmeyen aday (null) Haversine mesafesiyle sıralanır", () => {
      const matches = [match(donorA, 1.5), match(donorB, 3.0)];

      // A için yol null (Haversine 1.5 kullanılır), B için yol 1.2
      const roads = [null, { distanceKm: 1.2, durationMin: 2 }];

      const result = applyRoadDistances(matches, roads, "A_POS", 10);

      // B (yol 1.2) < A (haversine 1.5)
      expect(result[0].donor).toMatchObject(donorB);
      expect(result[0].rank).toBe(1);
      expect(result[0].distanceSource).toBe("osrm");

      expect(result[1].donor).toMatchObject(donorA);
      expect(result[1].rank).toBe(2);
      expect(result[1].distanceSource).toBe("haversine");
      expect(result[1].roadDistanceKm).toBeNull();
    });

    it("hiç yol gelmezse veya boşsa sıra aynen korunur ve rank 1'den verilir", () => {
      const matches = [match(donorA, 2), match(donorB, 5)];
      const roads = [null, null];

      const result = applyRoadDistances(matches, roads, "A_POS", 10);

      expect(result[0].donor).toMatchObject(donorA);
      expect(result[0].rank).toBe(1);
      expect(result[0].distanceSource).toBe("haversine");

      expect(result[1].donor).toMatchObject(donorB);
      expect(result[1].rank).toBe(2);
      expect(result[1].distanceSource).toBe("haversine");
    });
  });
});
