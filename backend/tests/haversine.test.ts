import { describe, expect, test } from 'vitest';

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
  toRadians
} from '../src/services/matching/haversine';
import type { CoordinatePoint } from '../src/services/matching/types';

describe('M2: Haversine Mesafe Fonksiyonu (haversine.ts)', () => {
  describe('Sabitler ve Yardımcılar', () => {
    test('Dünya yarıçapı R = 6371 km olmalıdır', () => {
      expect(EARTH_RADIUS_KM).toBe(6371);
    });

    test('Derece-radyan dönüşümü doğru çalışmalıdır', () => {
      expect(toRadians(0)).toBe(0);
      expect(toRadians(180)).toBeCloseTo(Math.PI, 8);
      expect(toRadians(90)).toBeCloseTo(Math.PI / 2, 8);
    });
  });

  describe('Adana - Mersin Doğrulaması (GOREV_DAGILIMI.md Kural 3)', () => {
    // Adana merkez: 36.9914, 35.3308
    // Mersin merkez: 36.8121, 34.6415
    const adana = { lat: 36.9914, lon: 35.3308 };
    const mersin = { lat: 36.8121, lon: 34.6415 };

    test('Adana ile Mersin arası kuş uçuşu ~64.5 km çıkmalıdır', () => {
      const distance = calculateDistance(
        adana.lat,
        adana.lon,
        mersin.lat,
        mersin.lon
      );

      // 64.458 km civarı çıkar, 64.5'e çok yakındır
      expect(distance).toBeGreaterThan(64.0);
      expect(distance).toBeLessThan(65.0);
      expect(Math.round(distance * 10) / 10).toBe(64.5);
    });

    test('decimals seçeneği ile yuvarlama doğru yapılmalıdır', () => {
      const rounded1 = calculateDistance(adana, mersin, { decimals: 1 });
      expect(rounded1).toBe(64.5);

      const rounded2 = calculateDistance(adana, mersin, { decimals: 2 });
      expect(rounded2).toBe(64.46);
    });
  });

  describe('Temel Mesafe Özellikleri', () => {
    test('Aynı koordinat arasındaki mesafe 0 km olmalıdır', () => {
      const dist = calculateDistance(36.9914, 35.3308, 36.9914, 35.3308);
      expect(dist).toBe(0);
    });

    test('Simetri: A -> B mesafesi B -> A mesafesine eşit olmalıdır', () => {
      const distAB = calculateDistance(36.9914, 35.3308, 36.8121, 34.6415);
      const distBA = calculateDistance(36.8121, 34.6415, 36.9914, 35.3308);
      expect(distAB).toBeCloseTo(distBA, 8);
    });

    test('haversineDistance takma adı (alias) calculateDistance ile aynı sonucu vermelidir', () => {
      const d1 = calculateDistance(36.9914, 35.3308, 36.8121, 34.6415);
      const d2 = haversineDistance(36.9914, 35.3308, 36.8121, 34.6415);
      expect(d1).toBe(d2);
    });
  });

  describe('Farklı Girdi Formatları Desteği (TypeScript Overload)', () => {
    const adana: CoordinatePoint = { latitude: 36.9914, longitude: 35.3308 };
    const mersin: CoordinatePoint = { latitude: 36.8121, longitude: 34.6415 };

    test('{ latitude, longitude } nesnelerini desteklemelidir', () => {
      const dist = calculateDistance(adana, mersin);
      expect(Math.round(dist * 10) / 10).toBe(64.5);
    });

    test('{ lat, lng } nesnelerini desteklemelidir', () => {
      const p1 = { lat: 36.9914, lng: 35.3308 };
      const p2 = { lat: 36.8121, lng: 34.6415 };
      const dist = calculateDistance(p1, p2);
      expect(Math.round(dist * 10) / 10).toBe(64.5);
    });
  });

  describe('Hata ve Sınır Değer Kontrolleri', () => {
    test('Geçersiz enlem sınırları hata vermelidir (-90 ile +90 dışı)', () => {
      expect(() => calculateDistance(95, 35, 36, 35)).toThrow(RangeError);
      expect(() => calculateDistance(-91, 35, 36, 35)).toThrow(RangeError);
    });

    test('Geçersiz boylam sınırları hata vermelidir (-180 ile +180 dışı)', () => {
      expect(() => calculateDistance(36, 185, 36, 35)).toThrow(RangeError);
      expect(() => calculateDistance(36, -181, 36, 35)).toThrow(RangeError);
    });

    test('Sayısal olmayan değerler TypeError fırlatmalıdır', () => {
      expect(() => calculateDistance('adana' as unknown as number, 35, 36, 35)).toThrow(TypeError);
      expect(() => calculateDistance(36, null as unknown as number, 36, 35)).toThrow(TypeError);
      expect(() => calculateDistance(36, NaN, 36, 35)).toThrow(TypeError);
    });
  });
});
