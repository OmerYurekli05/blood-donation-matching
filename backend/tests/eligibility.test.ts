import { describe, expect, it } from "vitest";
import {
  isEligible,
  MAX_DONOR_AGE,
  MIN_DONATION_INTERVAL_DAYS_DEFAULT,
  MIN_DONATION_INTERVAL_DAYS_FEMALE,
  MIN_DONATION_INTERVAL_DAYS_MALE,
  MIN_DONOR_AGE,
} from "../src/services/matching/eligibility.ts";

describe("Uygunluk Kuralları (X2): isEligible", () => {
  const baseDate = new Date("2026-11-30T12:00:00Z");

  describe("Son bağış tarihi kontrolü (erkek >= 90 gün, kadın >= 120 gün)", () => {
    it("hiç bağış yapmamış (lastDonationDate null veya undefined) bağışçı uygundur", () => {
      expect(isEligible({ lastDonationDate: null }, baseDate)).toBe(true);
      expect(isEligible({ lastDonationDate: undefined }, baseDate)).toBe(true);
      expect(isEligible({}, baseDate)).toBe(true);
    });

    it("erkek bağışçıda 89 gün önce bağış yapılmışsa uygun DEĞİL, 90 gün önce yapılmışsa UYGUN", () => {
      // 89 gün önce
      const d89 = new Date("2026-09-02T12:00:00Z");
      expect(isEligible({ gender: "male", lastDonationDate: d89 }, baseDate)).toBe(false);

      // 90 gün önce
      const d90 = new Date("2026-09-01T12:00:00Z");
      expect(isEligible({ gender: "male", lastDonationDate: d90 }, baseDate)).toBe(true);

      // 100 gün önce
      const d100 = new Date("2026-08-22T12:00:00Z");
      expect(isEligible({ gender: "male", lastDonationDate: d100 }, baseDate)).toBe(true);
    });

    it("kadın bağışçıda 119 gün önce bağış yapılmışsa uygun DEĞİL, 120 gün önce yapılmışsa UYGUN", () => {
      // 119 gün önce: 30 Kasım - 119 gün = 3 Ağustos
      const d119 = new Date("2026-08-03T12:00:00Z");
      expect(isEligible({ gender: "female", lastDonationDate: d119 }, baseDate)).toBe(false);

      // 120 gün önce: 30 Kasım - 120 gün = 2 Ağustos
      const d120 = new Date("2026-08-02T12:00:00Z");
      expect(isEligible({ gender: "female", lastDonationDate: d120 }, baseDate)).toBe(true);
    });

    it("cinsiyet belirtilmemişse erkek sınırı olan 90 gün uygulanır", () => {
      const d89 = new Date("2026-09-02T12:00:00Z");
      expect(isEligible({ gender: null, lastDonationDate: d89 }, baseDate)).toBe(false);

      const d90 = new Date("2026-09-01T12:00:00Z");
      expect(isEligible({ gender: null, lastDonationDate: d90 }, baseDate)).toBe(true);
    });

    it("gelecek tarihli bağış tarihi geçersizdir ve false döner", () => {
      const futureDate = new Date("2026-12-05T12:00:00Z");
      expect(isEligible({ lastDonationDate: futureDate }, baseDate)).toBe(false);
    });
  });

  describe("Yaş sınırı kontrolü (18–65 yaş)", () => {
    it("doğum tarihi belirtilmemişse (null/undefined) yaş süzgeci uygulanmaz (uygundur)", () => {
      expect(isEligible({ birthDate: null }, baseDate)).toBe(true);
      expect(isEligible({ birthDate: undefined }, baseDate)).toBe(true);
    });

    it("18 yaşını doldurmamış adaylar uygun DEĞİLDİR (17 yaş 364 gün)", () => {
      // 18. doğum gününe 1 gün kala (2008-12-01)
      const almost18 = new Date("2008-12-01T00:00:00Z");
      expect(isEligible({ birthDate: almost18 }, baseDate)).toBe(false);
    });

    it("tam 18. doğum gününde bağışçı UYGUNDUR", () => {
      // Tam 18 yaş: 2008-11-30
      const exact18 = new Date("2008-11-30T00:00:00Z");
      expect(isEligible({ birthDate: exact18 }, baseDate)).toBe(true);
    });

    it("18 ile 65 yaş arasındaki bağışçılar UYGUNDUR", () => {
      const age30 = new Date("1996-05-15T00:00:00Z");
      expect(isEligible({ birthDate: age30 }, baseDate)).toBe(true);
    });

    it("65 yaşındaki bağışçı UYGUNDUR", () => {
      // 65 yaşında (1961-05-15)
      const age65 = new Date("1961-05-15T00:00:00Z");
      expect(isEligible({ birthDate: age65 }, baseDate)).toBe(true);
    });

    it("66. doğum gününe giren (> 65 yaş) bağışçı uygun DEĞİLDİR", () => {
      // 66. doğum günü: 1960-11-30
      const age66 = new Date("1960-11-30T00:00:00Z");
      expect(isEligible({ birthDate: age66 }, baseDate)).toBe(false);
    });
  });

  describe("Sabitler", () => {
    it("doğru sınır sabitlerine sahiptir", () => {
      expect(MIN_DONATION_INTERVAL_DAYS_MALE).toBe(90);
      expect(MIN_DONATION_INTERVAL_DAYS_FEMALE).toBe(120);
      expect(MIN_DONATION_INTERVAL_DAYS_DEFAULT).toBe(90);
      expect(MIN_DONOR_AGE).toBe(18);
      expect(MAX_DONOR_AGE).toBe(65);
    });
  });
});
