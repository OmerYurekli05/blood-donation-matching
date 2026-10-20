import { describe, expect, test } from 'vitest';

/**
 * M1 Görevi: Kan Grubu Uyumluluk Matrisi Birim Testleri (TypeScript)
 *
 * 8 kan grubunun alıcı-bağışçı kurallarını doğrular:
 * - 0- : Yalnızca 0- alabilir
 * - 0+ : 0-, 0+
 * - A- : 0-, A-
 * - A+ : 0-, 0+, A-, A+
 * - B- : 0-, B-
 * - B+ : 0-, 0+, B-, B+
 * - AB- : 0-, A-, B-, AB-
 * - AB+ : 0-, 0+, A-, A+, B-, B+, AB-, AB+ (hepsi)
 */

import {
  BLOOD_TYPES,
  COMPATIBILITY,
  getCompatibleDonorTypes,
  isBloodTypeCompatible,
  isValidBloodType,
  normalizeBloodType,
  type BloodType
} from '../src/services/matching/compatibility';

describe('M1: Kan Grubu Uyumluluk Matrisi (compatibility.ts)', () => {
  describe('Desteklenen Kan Grupları ve Sabitler', () => {
    test('8 temel kan grubunu eksiksiz içermelidir', () => {
      expect(BLOOD_TYPES).toHaveLength(8);
      expect(BLOOD_TYPES).toEqual(
        expect.arrayContaining(['0-', '0+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'])
      );
    });

    test('COMPATIBILITY sabiti 8 kan grubu için tanımlı olmalıdır', () => {
      const keys = Object.keys(COMPATIBILITY);
      expect(keys).toHaveLength(8);
      BLOOD_TYPES.forEach((type) => {
        expect(COMPATIBILITY).toHaveProperty(type);
        expect(Array.isArray(COMPATIBILITY[type])).toBe(true);
      });
    });

    test('COMPATIBILITY sabiti donmuş (immutable) olmalıdır', () => {
      expect(Object.isFrozen(COMPATIBILITY)).toBe(true);
      expect(Object.isFrozen(COMPATIBILITY['0-'])).toBe(true);
    });
  });

  describe('8 Kan Grubu için getCompatibleDonorTypes() Doğrulaması', () => {
    test('0- alıcısı: Yalnızca 0- bağışçı alabilir', () => {
      const donors = getCompatibleDonorTypes('0-');
      expect(donors).toEqual(['0-']);
    });

    test('0+ alıcısı: 0- ve 0+ bağışçı alabilir', () => {
      const donors = getCompatibleDonorTypes('0+');
      expect(donors.sort()).toEqual(['0-', '0+'].sort());
    });

    test('A- alıcısı: 0- ve A- bağışçı alabilir', () => {
      const donors = getCompatibleDonorTypes('A-');
      expect(donors.sort()).toEqual(['0-', 'A-'].sort());
    });

    test('A+ alıcısı: 0-, 0+, A- ve A+ bağışçı alabilir', () => {
      const donors = getCompatibleDonorTypes('A+');
      expect(donors.sort()).toEqual(['0-', '0+', 'A-', 'A+'].sort());
    });

    test('B- alıcısı: 0- ve B- bağışçı alabilir', () => {
      const donors = getCompatibleDonorTypes('B-');
      expect(donors.sort()).toEqual(['0-', 'B-'].sort());
    });

    test('B+ alıcısı: 0-, 0+, B- ve B+ bağışçı alabilir', () => {
      const donors = getCompatibleDonorTypes('B+');
      expect(donors.sort()).toEqual(['0-', '0+', 'B-', 'B+'].sort());
    });

    test('AB- alıcısı: 0-, A-, B- ve AB- bağışçı alabilir', () => {
      const donors = getCompatibleDonorTypes('AB-');
      expect(donors.sort()).toEqual(['0-', 'A-', 'B-', 'AB-'].sort());
    });

    test('AB+ alıcısı: Evrensel alıcıdır, 8 grubun hepsini alabilir', () => {
      const donors = getCompatibleDonorTypes('AB+');
      expect(donors.sort()).toEqual(
        ['0-', '0+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'].sort()
      );
    });
  });

  describe('Dönen Dizinin Bağımsızlığı (Immutability)', () => {
    test('Dönen dizi değiştirildiğinde dahili matris bozulmamalıdır', () => {
      const donors = getCompatibleDonorTypes('0-');
      donors.push('AB+');
      expect(getCompatibleDonorTypes('0-')).toEqual(['0-']);
    });
  });

  describe('Varyasyonlar ve Normalizasyon', () => {
    test('Uluslararası "O" harfi ile "0" rakamı birbirine denk olmalıdır', () => {
      expect(getCompatibleDonorTypes('O-')).toEqual(getCompatibleDonorTypes('0-'));
      expect(getCompatibleDonorTypes('O+')).toEqual(getCompatibleDonorTypes('0+'));
      expect(normalizeBloodType('o-')).toBe('0-');
      expect(normalizeBloodType('o+')).toBe('0+');
    });

    test('Prisma enum eşleştirmeleri doğru normalize edilmelidir', () => {
      expect(normalizeBloodType('A_POS')).toBe('A+');
      expect(normalizeBloodType('A_NEG')).toBe('A-');
      expect(normalizeBloodType('AB_POS')).toBe('AB+');
      expect(normalizeBloodType('O_POS')).toBe('0+');
      expect(normalizeBloodType('ZERO_NEG')).toBe('0-');
    });

    test('Küçük harf ve boşluklar tolere edilmelidir', () => {
      expect(getCompatibleDonorTypes('  a+  ')).toEqual(getCompatibleDonorTypes('A+'));
      expect(getCompatibleDonorTypes('ab-')).toEqual(getCompatibleDonorTypes('AB-'));
    });
  });

  describe('Hata Yönetimi ve Geçerlilik Kontrolü (Type Guard)', () => {
    test('Geçersiz kan grubu girildiğinde anlamlı bir hata fırlatmalıdır', () => {
      expect(() => getCompatibleDonorTypes('C+')).toThrow(/Geçersiz kan grubu/);
      expect(() => getCompatibleDonorTypes('X-')).toThrow(/Geçersiz kan grubu/);
      expect(() => getCompatibleDonorTypes('')).toThrow(/Geçersiz kan grubu/);
      expect(() => getCompatibleDonorTypes(null as unknown as BloodType)).toThrow(TypeError);
    });

    test('isValidBloodType fonksiyonu Type Guard olarak doğru sonuç vermelidir', () => {
      expect(isValidBloodType('A+')).toBe(true);
      expect(isValidBloodType('0-')).toBe(true);
      expect(isValidBloodType('O+')).toBe(true);
      expect(isValidBloodType('A_POS')).toBe(true);
      expect(isValidBloodType('XYZ')).toBe(false);
      expect(isValidBloodType(123)).toBe(false);
      expect(isValidBloodType(null)).toBe(false);
      expect(isValidBloodType(undefined)).toBe(false);
    });

    test('isBloodTypeCompatible doğrudan alıcı-bağışçı uyumunu doğrulamalıdır', () => {
      // 0- bağışçı herkese verebilir
      expect(isBloodTypeCompatible('A+', '0-')).toBe(true);
      expect(isBloodTypeCompatible('0-', '0-')).toBe(true);
      expect(isBloodTypeCompatible('AB+', '0-')).toBe(true);

      // AB+ bağışçı sadece AB+'ya verebilir
      expect(isBloodTypeCompatible('AB+', 'AB+')).toBe(true);
      expect(isBloodTypeCompatible('A+', 'AB+')).toBe(false);
      expect(isBloodTypeCompatible('0-', 'AB+')).toBe(false);

      // Rh uyumsuzluğu (Rh- alıcı Rh+ alamaz)
      expect(isBloodTypeCompatible('A-', 'A+')).toBe(false);
      expect(isBloodTypeCompatible('0-', '0+')).toBe(false);
    });
  });
});
