import { describe, expect, it, vi } from "vitest";
import {
  applyRoadDistances,
  getRoadDistances,
  type RoadDistance,
} from "../src/services/matching/osrm.ts";

// OSRM'e gerçek istek atılmaz; fetch yerine sahte bir fonksiyon verilir.

const balcali = { latitude: 37.0602, longitude: 35.3597 };
const donorA = { latitude: 37.0017, longitude: 35.3289 };
const donorB = { latitude: 36.9914, longitude: 35.3308 };
const baseUrl = "https://osrm.test";

function fakeFetch(body: unknown, init: { ok?: boolean } = {}) {
  return vi.fn(async () => ({
    ok: init.ok ?? true,
    json: async () => body,
  })) as unknown as typeof fetch;
}

describe("getRoadDistances", () => {
  it("tek table isteği atar; koordinatları boylam,enlem sırasıyla yazar", async () => {
    const fetchFn = fakeFetch({
      code: "Ok",
      distances: [[0, 9521.6, 4200]],
      durations: [[0, 669.9, 300]],
    });

    await getRoadDistances(balcali, [donorA, donorB], { baseUrl: `${baseUrl}/`, fetchFn });

    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = vi.mocked(fetchFn).mock.calls[0];
    expect(url).toBe(
      "https://osrm.test/table/v1/driving/35.3597,37.0602;35.3289,37.0017;35.3308,36.9914" +
        "?sources=0&annotations=distance,duration",
    );
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("metreyi km'ye, saniyeyi dakikaya çevirir; sıra hedeflerle aynıdır", async () => {
    const fetchFn = fakeFetch({
      code: "Ok",
      distances: [[0, 9521.6, 4200]],
      durations: [[0, 669.9, 20]],
    });

    const roads = await getRoadDistances(balcali, [donorA, donorB], { baseUrl, fetchFn });

    expect(roads).toEqual([
      { distanceKm: 9.52, durationMin: 11 },
      // 20 sn bile olsa en az 1 dakika gösterilir.
      { distanceKm: 4.2, durationMin: 1 },
    ]);
  });

  it("rota bulunamayan hedef için null döner, diğerleri dolu kalır", async () => {
    const fetchFn = fakeFetch({
      code: "Ok",
      distances: [[0, null, 4200]],
      durations: [[0, null, 300]],
    });

    const roads = await getRoadDistances(balcali, [donorA, donorB], { baseUrl, fetchFn });

    expect(roads).toEqual([null, { distanceKm: 4.2, durationMin: 5 }]);
  });

  it.each([
    ["HTTP hatası", fakeFetch({}, { ok: false })],
    ["OSRM hata kodu", fakeFetch({ code: "InvalidQuery" })],
    ["eksik tablo", fakeFetch({ code: "Ok" })],
    [
      "ağ hatası ya da zaman aşımı",
      vi.fn(async () => {
        throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
      }) as unknown as typeof fetch,
    ],
  ])("%s olursa hepsi null döner (Haversine'e düşülür)", async (_, fetchFn) => {
    const roads = await getRoadDistances(balcali, [donorA, donorB], { baseUrl, fetchFn });
    expect(roads).toEqual([null, null]);
  });

  it("3 saniyede cevap gelmezse beklemeyi bırakır", async () => {
    // Sinyal tetiklenene kadar cevap vermeyen sahte sunucu.
    const fetchFn = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise((_, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        }),
    ) as unknown as typeof fetch;

    const started = Date.now();
    const roads = await getRoadDistances(balcali, [donorA], { baseUrl, fetchFn, timeoutMs: 50 });

    expect(roads).toEqual([null]);
    expect(Date.now() - started).toBeLessThan(1000);
  });

  it("hedef yoksa istek atmaz", async () => {
    const fetchFn = fakeFetch({});
    expect(await getRoadDistances(balcali, [], { baseUrl, fetchFn })).toEqual([]);
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe("applyRoadDistances", () => {
  // Haversine sırası: a (1 km), b (2 km), c (3 km), d (4 km)
  const matches = ["a", "b", "c", "d"].map((donor, i) => ({ distanceKm: i + 1, donor }));
  const road = (distanceKm: number): RoadDistance => ({ distanceKm, durationMin: 5 });

  it("yol mesafesi gelen adayları yol mesafesine göre yeniden sıralar ve rank'i yeniler", () => {
    const ranked = applyRoadDistances(matches, [road(6), road(2.5), road(3)]);

    expect(ranked.map((m) => [m.rank, m.donor, m.distanceSource])).toEqual([
      [1, "b", "osrm"],
      [2, "c", "osrm"],
      [3, "a", "osrm"],
      [4, "d", "haversine"],
    ]);
    expect(ranked[0]).toEqual({
      rank: 1,
      distanceKm: 2,
      roadDistanceKm: 2.5,
      roadDurationMin: 5,
      distanceSource: "osrm",
      donor: "b",
    });
  });

  it("yol mesafesi gelmeyen aday Haversine değeriyle sıralanır", () => {
    const ranked = applyRoadDistances(matches, [road(5), null, road(2.5)]);

    expect(ranked.map((m) => m.donor)).toEqual(["b", "c", "a", "d"]);
    expect(ranked[0]).toMatchObject({
      roadDistanceKm: null,
      roadDurationMin: null,
      distanceSource: "haversine",
    });
  });

  it("OSRM hiç cevap vermezse Haversine sırası aynen kalır", () => {
    const ranked = applyRoadDistances(matches, [null, null, null, null]);

    expect(ranked.map((m) => [m.rank, m.donor, m.distanceSource])).toEqual([
      [1, "a", "haversine"],
      [2, "b", "haversine"],
      [3, "c", "haversine"],
      [4, "d", "haversine"],
    ]);
  });
});
