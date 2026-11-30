import { describe, expect, it } from "vitest";
import { calculateScore } from "../src/services/matching/scoring.ts";

describe("X2 ağırlıklı puan", () => {
  const params = { distanceKm: 1, maxRadiusKm: 10, exactMatch: false };

  it("bulunan yarıçapı kullanır ve geçmişi olmayan bağışçıya 0,5 uygular", () => {
    expect(calculateScore(params)).toBe(0.615);
    expect(calculateScore({ ...params, maxRadiusKm: 5 })).toBe(0.555);
  });

  it("aynı mesafede tam kan grubu uyumuna 0,25 ekler", () => {
    expect(calculateScore({ ...params, exactMatch: true })).toBe(0.865);
  });

  it("yarıçapı aşan yol mesafesinde mesafe bileşenini sıfırlar", () => {
    expect(calculateScore({ ...params, distanceKm: 15, responseRate: 0 })).toBe(0);
  });

  it("yanıt oranını ağırlıklandırır ve sonucu üç ondalığa yuvarlar", () => {
    expect(calculateScore({ ...params, responseRate: 1 / 3 })).toBe(0.59);
    expect(calculateScore({ ...params, responseRate: 0.12345 })).toBe(0.559);
  });
});
