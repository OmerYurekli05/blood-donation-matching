import { describe, expect, test } from "vitest";

/**
 * M2 Görevi: Haversine Mesafe Fonksiyonu Birim Testleri (TypeScript)
 *
 * Geçiş kuralı 3 doğrulaması:
 * "Adana merkez (36.9914, 35.3308) ile Mersin merkez (36.8121, 34.6415) arası
 * kuş uçuşu ~64,5 km çıkmalı."
 */

import {
  EARTH_RADIUS_KM,
  calculateDistance,
  haversineDistance,
  toRadians,
} from "../src/services/matching/haversine.ts";
import type { Coordinates } from "../src/services/matching/types.ts";

describe("M2: Haversine Mesafe Fonksiyonu (haversine.ts)", () => {
  describe("Sabitler ve Yardımcılar", () => {
    test("Dünya yarıçapı R = 6371 km olmalıdır", () => {
      expect(EARTH_RADIUS_KM).toBe(6371);
    });

    test("Derece-radyan dönüşümü doğru çalışmalıdır", () => {
      expect(toRadians(0)).toBe(0);
      expect(toRadians(180)).toBeCloseTo(Math.PI, 8);
      expect(toRadians(90)).toBeCloseTo(Math.PI / 2, 8);
    });
  });

  describe("Adana - Mersin Doğrulaması (GOREV_DAGILIMI.md Kural 3)", () => {
    // Adana merkez: 36.9914, 35.3308
    // Mersin merkez: 36.8121, 34.6415
    const adana: Coordinates = { latitude: 36.9914, longitude: 35.3308 };
    const mersin: Coordinates = { latitude: 36.8121, longitude: 34.6415 };

    test("Adana ile Mersin arası kuş uçuşu ~64.5 km çıkmalıdır", () => {
      const distance = calculateDistance(adana, mersin);

      // 64.458 km civarı çıkar, 64.5'e çok yakındır
      expect(distance).toBeGreaterThan(64.0);
      expect(distance).toBeLessThan(65.0);
      expect(Math.round(distance * 10) / 10).toBe(64.5);
    });

    test("decimals seçeneği ile yuvarlama doğru yapılmalıdır", () => {
      const rounded1 = calculateDistance(adana, mersin, { decimals: 1 });
      expect(rounded1).toBe(64.5);

      const rounded2 = calculateDistance(adana, mersin, { decimals: 2 });
      expect(rounded2).toBe(64.45);
    });
  });

  describe("Temel Mesafe Özellikleri", () => {
    const adana: Coordinates = { latitude: 36.9914, longitude: 35.3308 };
    const mersin: Coordinates = { latitude: 36.8121, longitude: 34.6415 };

    test("Aynı koordinat arasındaki mesafe 0 km olmalıdır", () => {
      const dist = calculateDistance(adana, adana);
      expect(dist).toBe(0);
    });

    test("Simetri: A -> B mesafesi B -> A mesafesine eşit olmalıdır", () => {
      const distAB = calculateDistance(adana, mersin);
      const distBA = calculateDistance(mersin, adana);
      expect(distAB).toBeCloseTo(distBA, 8);
    });

    test("haversineDistance takma adı (alias) calculateDistance ile aynı sonucu vermelidir", () => {
      const d1 = calculateDistance(adana, mersin);
      const d2 = haversineDistance(adana, mersin);
      expect(d1).toBe(d2);
    });
  });

  describe("Hata ve Sınır Değer Kontrolleri", () => {
    const adana: Coordinates = { latitude: 36.9914, longitude: 35.3308 };

    test("Geçersiz enlem sınırları hata vermelidir (-90 ile +90 dışı)", () => {
      expect(() => calculateDistance({ latitude: 95, longitude: 35 }, adana)).toThrow(RangeError);
      expect(() => calculateDistance({ latitude: -91, longitude: 35 }, adana)).toThrow(RangeError);
    });

    test("Geçersiz boylam sınırları hata vermelidir (-180 ile +180 dışı)", () => {
      expect(() => calculateDistance({ latitude: 36, longitude: 185 }, adana)).toThrow(RangeError);
      expect(() => calculateDistance({ latitude: 36, longitude: -181 }, adana)).toThrow(RangeError);
    });

    test("Sayısal olmayan değerler TypeError fırlatmalıdır", () => {
      expect(() =>
        calculateDistance({ latitude: "adana" as unknown as number, longitude: 35 }, adana),
      ).toThrow(TypeError);
      expect(() =>
        calculateDistance({ latitude: 36, longitude: null as unknown as number }, adana),
      ).toThrow(TypeError);
      expect(() => calculateDistance({ latitude: 36, longitude: NaN }, adana)).toThrow(TypeError);
    });

    test("Eksik veya geçersiz nokta nesnesi TypeError fırlatmalıdır", () => {
      expect(() => calculateDistance(null as unknown as Coordinates, adana)).toThrow(TypeError);
      expect(() => calculateDistance(adana, undefined as unknown as Coordinates)).toThrow(
        TypeError,
      );
    });
  });
});
