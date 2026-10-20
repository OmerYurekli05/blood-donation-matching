import { describe, expect, test } from "vitest";

/**
 * M1 Görevi: Kan Grubu Uyumluluk Matrisi Birim Testleri (TypeScript)
 *
 * 8 kan grubunun (@bdm/shared BloodType) alıcı-bağışçı kurallarını doğrular:
 * - O_NEG  (0-) : Yalnızca O_NEG alabilir
 * - O_POS  (0+) : O_NEG, O_POS
 * - A_NEG  (A-) : O_NEG, A_NEG
 * - A_POS  (A+) : O_NEG, O_POS, A_NEG, A_POS
 * - B_NEG  (B-) : O_NEG, B_NEG
 * - B_POS  (B+) : O_NEG, O_POS, B_NEG, B_POS
 * - AB_NEG (AB-): O_NEG, A_NEG, B_NEG, AB_NEG
 * - AB_POS (AB+): O_NEG, O_POS, A_NEG, A_POS, B_NEG, B_POS, AB_NEG, AB_POS (hepsi)
 */

import {
  BLOOD_TYPES,
  BLOOD_TYPE_LABELS,
  COMPATIBILITY,
  getCompatibleDonorTypes,
  isBloodTypeCompatible,
  isValidBloodType,
  type BloodType,
} from "../src/services/matching/compatibility.ts";

describe("M1: Kan Grubu Uyumluluk Matrisi (compatibility.ts)", () => {
  describe("Desteklenen Kan Grupları ve Sabitler", () => {
    test("8 temel kan grubunu eksiksiz içermelidir", () => {
      expect(BLOOD_TYPES).toHaveLength(8);
      expect(BLOOD_TYPES).toEqual(
        expect.arrayContaining([
          "A_POS",
          "A_NEG",
          "B_POS",
          "B_NEG",
          "AB_POS",
          "AB_NEG",
          "O_POS",
          "O_NEG",
        ]),
      );
    });

    test("COMPATIBILITY sabiti 8 kan grubu için tanımlı olmalıdır", () => {
      const keys = Object.keys(COMPATIBILITY);
      expect(keys).toHaveLength(8);
      BLOOD_TYPES.forEach((type) => {
        expect(COMPATIBILITY).toHaveProperty(type);
        expect(Array.isArray(COMPATIBILITY[type])).toBe(true);
      });
    });

    test("COMPATIBILITY sabiti donmuş (immutable) olmalıdır", () => {
      expect(Object.isFrozen(COMPATIBILITY)).toBe(true);
      expect(Object.isFrozen(COMPATIBILITY["O_NEG"])).toBe(true);
      expect(Object.isFrozen(COMPATIBILITY["AB_POS"])).toBe(true);
    });
  });

  describe("8 Kan Grubu için getCompatibleDonorTypes() Doğrulaması", () => {
    test("O_NEG alıcısı: Yalnızca O_NEG bağışçı alabilir", () => {
      const donors = getCompatibleDonorTypes("O_NEG");
      expect(donors).toEqual(["O_NEG"]);
    });

    test("O_POS alıcısı: O_NEG ve O_POS bağışçı alabilir", () => {
      const donors = getCompatibleDonorTypes("O_POS");
      expect(donors.sort()).toEqual(["O_NEG", "O_POS"].sort());
    });

    test("A_NEG alıcısı: O_NEG ve A_NEG bağışçı alabilir", () => {
      const donors = getCompatibleDonorTypes("A_NEG");
      expect(donors.sort()).toEqual(["O_NEG", "A_NEG"].sort());
    });

    test("A_POS alıcısı: O_NEG, O_POS, A_NEG ve A_POS bağışçı alabilir", () => {
      const donors = getCompatibleDonorTypes("A_POS");
      expect(donors.sort()).toEqual(["O_NEG", "O_POS", "A_NEG", "A_POS"].sort());
    });

    test("B_NEG alıcısı: O_NEG ve B_NEG bağışçı alabilir", () => {
      const donors = getCompatibleDonorTypes("B_NEG");
      expect(donors.sort()).toEqual(["O_NEG", "B_NEG"].sort());
    });

    test("B_POS alıcısı: O_NEG, O_POS, B_NEG ve B_POS bağışçı alabilir", () => {
      const donors = getCompatibleDonorTypes("B_POS");
      expect(donors.sort()).toEqual(["O_NEG", "O_POS", "B_NEG", "B_POS"].sort());
    });

    test("AB_NEG alıcısı: O_NEG, A_NEG, B_NEG ve AB_NEG bağışçı alabilir", () => {
      const donors = getCompatibleDonorTypes("AB_NEG");
      expect(donors.sort()).toEqual(["O_NEG", "A_NEG", "B_NEG", "AB_NEG"].sort());
    });

    test("AB_POS alıcısı: Evrensel alıcıdır, 8 grubun hepsini alabilir", () => {
      const donors = getCompatibleDonorTypes("AB_POS");
      expect(donors.sort()).toEqual(
        ["O_NEG", "O_POS", "A_NEG", "A_POS", "B_NEG", "B_POS", "AB_NEG", "AB_POS"].sort(),
      );
    });
  });

  describe("Dönen Dizinin Bağımsızlığı (Immutability)", () => {
    test("Dönen dizi değiştirildiğinde dahili matris bozulmamalıdır", () => {
      const donors = getCompatibleDonorTypes("O_NEG");
      donors.push("AB_POS");
      expect(getCompatibleDonorTypes("O_NEG")).toEqual(["O_NEG"]);
    });
  });

  describe("Ekran Etiketleri (BLOOD_TYPE_LABELS)", () => {
    test("8 kan grubu için doğru Türkçe etiketler tanımlı olmalıdır", () => {
      expect(BLOOD_TYPE_LABELS.A_POS).toBe("A Rh+");
      expect(BLOOD_TYPE_LABELS.A_NEG).toBe("A Rh−");
      expect(BLOOD_TYPE_LABELS.B_POS).toBe("B Rh+");
      expect(BLOOD_TYPE_LABELS.B_NEG).toBe("B Rh−");
      expect(BLOOD_TYPE_LABELS.AB_POS).toBe("AB Rh+");
      expect(BLOOD_TYPE_LABELS.AB_NEG).toBe("AB Rh−");
      expect(BLOOD_TYPE_LABELS.O_POS).toBe("0 Rh+");
      expect(BLOOD_TYPE_LABELS.O_NEG).toBe("0 Rh−");
    });
  });

  describe("Hata Yönetimi ve Geçerlilik Kontrolü (Type Guard)", () => {
    test("Geçersiz kan grubu girildiğinde anlamlı bir hata fırlatmalıdır", () => {
      expect(() => getCompatibleDonorTypes("C_POS" as BloodType)).toThrow(/Geçersiz kan grubu/);
      expect(() => getCompatibleDonorTypes("X_NEG" as BloodType)).toThrow(/Geçersiz kan grubu/);
      expect(() => getCompatibleDonorTypes("" as BloodType)).toThrow(/Geçersiz kan grubu/);
      expect(() => getCompatibleDonorTypes(null as unknown as BloodType)).toThrow(TypeError);
    });

    test("isValidBloodType fonksiyonu Type Guard olarak doğru sonuç vermelidir", () => {
      expect(isValidBloodType("A_POS")).toBe(true);
      expect(isValidBloodType("A_NEG")).toBe(true);
      expect(isValidBloodType("O_NEG")).toBe(true);
      expect(isValidBloodType("AB_POS")).toBe(true);
      expect(isValidBloodType("XYZ")).toBe(false);
      expect(isValidBloodType("0-")).toBe(false);
      expect(isValidBloodType(123)).toBe(false);
      expect(isValidBloodType(null)).toBe(false);
      expect(isValidBloodType(undefined)).toBe(false);
    });

    test("isBloodTypeCompatible doğrudan alıcı-bağışçı uyumunu doğrulamalıdır", () => {
      // O_NEG bağışçı herkese verebilir
      expect(isBloodTypeCompatible("A_POS", "O_NEG")).toBe(true);
      expect(isBloodTypeCompatible("O_NEG", "O_NEG")).toBe(true);
      expect(isBloodTypeCompatible("AB_POS", "O_NEG")).toBe(true);

      // AB_POS bağışçı sadece AB_POS'a verebilir
      expect(isBloodTypeCompatible("AB_POS", "AB_POS")).toBe(true);
      expect(isBloodTypeCompatible("A_POS", "AB_POS")).toBe(false);
      expect(isBloodTypeCompatible("O_NEG", "AB_POS")).toBe(false);

      // Rh uyumsuzluğu (Rh- alıcı Rh+ alamaz)
      expect(isBloodTypeCompatible("A_NEG", "A_POS")).toBe(false);
      expect(isBloodTypeCompatible("O_NEG", "O_POS")).toBe(false);
    });
  });
});
