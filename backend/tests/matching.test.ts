import { describe, expect, it } from "vitest";
import {
  BLOOD_TYPES,
  BLOOD_TYPE_LABELS,
  COMPATIBILITY,
  EARTH_RADIUS_KM,
  INITIAL_RADIUS_KM,
  MAX_RADIUS_KM,
  RADIUS_STEPS,
  calculateDistance,
  calculateTargetDonorCount,
  determineSearchRadius,
  expandRadius,
  filterByRadius,
  findMatches,
  getCompatibleDonorTypes,
  haversineDistance,
  isBloodTypeCompatible,
  isValidBloodType,
  toRadians,
  type BloodType,
  type Coordinates,
  type DonorCandidate,
  type MatchRequestInput,
} from "../src/services/matching/index.ts";

/**
 * T1: Eşleştirme Motoru Birim Testleri
 *
 * Görev tanımı (docs/GOREV_DAGILIMI.md ve docs/PROJE.md):
 * "T1 | Eşleştirme birim testleri | Vitest: 8 kan grubu, Haversine doğruluğu, yarıçap.
 *  Koddan önce, docs/PROJE.md'deki tablodan yazılır."
 *
 * Kapsam:
 * 1. 8 kan grubu uyumluluk matrisi (M1)
 * 2. Haversine kuş uçuşu mesafe formülü ve Adana-Mersin doğrulaması (M2)
 * 3. Kademeli yarıçap genişletme algoritması 5 -> 10 -> 25 -> 50 km (M3)
 */

describe("T1: Eşleştirme Birim Testleri (matching.test.ts)", () => {
  // 1. KAN GRUBU UYUMLULUK MATRİSİ (M1)
  describe("1. Kan Grubu Uyumluluk Matrisi (docs/PROJE.md Tablosu)", () => {
    it("8 uluslararası kan grubunu (@bdm/shared) eksiksiz içerir", () => {
      expect(BLOOD_TYPES).toHaveLength(8);
      const expectedTypes: BloodType[] = [
        "A_POS",
        "A_NEG",
        "B_POS",
        "B_NEG",
        "AB_POS",
        "AB_NEG",
        "O_POS",
        "O_NEG",
      ];
      expect([...BLOOD_TYPES].sort()).toEqual(expectedTypes.sort());
    });

    it("tüm kan grupları için Türkçe ekran etiketleri (BLOOD_TYPE_LABELS) tanımlıdır", () => {
      for (const type of BLOOD_TYPES) {
        expect(BLOOD_TYPE_LABELS[type]).toBeDefined();
        expect(typeof BLOOD_TYPE_LABELS[type]).toBe("string");
      }
      expect(BLOOD_TYPE_LABELS.O_NEG).toBe("0 Rh−");
      expect(BLOOD_TYPE_LABELS.A_POS).toBe("A Rh+");
    });

    describe("docs/PROJE.md Uyumluluk Tablosuna Göre 8 Alıcı Grubu", () => {
      it("0- (O_NEG) alıcısı: Yalnızca 0- (O_NEG) bağışçıdan alabilir", () => {
        const donors = getCompatibleDonorTypes("O_NEG");
        expect(donors).toEqual(["O_NEG"]);
      });

      it("0+ (O_POS) alıcısı: 0- ve 0+ bağışçılardan alabilir", () => {
        const donors = getCompatibleDonorTypes("O_POS");
        expect(donors.sort()).toEqual(["O_NEG", "O_POS"].sort());
      });

      it("A- (A_NEG) alıcısı: 0- ve A- bağışçılardan alabilir", () => {
        const donors = getCompatibleDonorTypes("A_NEG");
        expect(donors.sort()).toEqual(["O_NEG", "A_NEG"].sort());
      });

      it("A+ (A_POS) alıcısı: 0-, 0+, A- ve A+ bağışçılardan alabilir", () => {
        const donors = getCompatibleDonorTypes("A_POS");
        expect(donors.sort()).toEqual(["O_NEG", "O_POS", "A_NEG", "A_POS"].sort());
      });

      it("B- (B_NEG) alıcısı: 0- ve B- bağışçılardan alabilir", () => {
        const donors = getCompatibleDonorTypes("B_NEG");
        expect(donors.sort()).toEqual(["O_NEG", "B_NEG"].sort());
      });

      it("B+ (B_POS) alıcısı: 0-, 0+, B- ve B+ bağışçılardan alabilir", () => {
        const donors = getCompatibleDonorTypes("B_POS");
        expect(donors.sort()).toEqual(["O_NEG", "O_POS", "B_NEG", "B_POS"].sort());
      });

      it("AB- (AB_NEG) alıcısı: 0-, A-, B- ve AB- bağışçılardan alabilir", () => {
        const donors = getCompatibleDonorTypes("AB_NEG");
        expect(donors.sort()).toEqual(["O_NEG", "A_NEG", "B_NEG", "AB_NEG"].sort());
      });

      it("AB+ (AB_POS) alıcısı: Evrensel alıcıdır, 8 grubun hepsinden alabilir", () => {
        const donors = getCompatibleDonorTypes("AB_POS");
        expect(donors.sort()).toEqual(
          ["O_NEG", "O_POS", "A_NEG", "A_POS", "B_NEG", "B_POS", "AB_NEG", "AB_POS"].sort(),
        );
        expect(donors).toHaveLength(8);
      });
    });

    describe("Biyolojik Eritrosit Uyumluluk Kuralları", () => {
      it("0- (O_NEG) evrensel vericidir: 8 grubun tamamına kan verebilir", () => {
        for (const recipient of BLOOD_TYPES) {
          expect(
            isBloodTypeCompatible(recipient, "O_NEG"),
            `O_NEG vericisi ${recipient} alıcısına verebilmeli`,
          ).toBe(true);
        }
      });

      it("AB+ (AB_POS) evrensel alıcıdır: 8 grubun tamamından kan alabilir", () => {
        for (const donor of BLOOD_TYPES) {
          expect(
            isBloodTypeCompatible("AB_POS", donor),
            `AB_POS alıcısı ${donor} vericisinden alabilmeli`,
          ).toBe(true);
        }
      });

      it("Öz-uyumluluk: Her kan grubu kendi grubundaki bağışçıdan kan alabilir", () => {
        for (const type of BLOOD_TYPES) {
          expect(isBloodTypeCompatible(type, type), `${type} kendine kan verebilmeli`).toBe(true);
        }
      });

      it("Rh kuralı: Rh- alıcı asla Rh+ vericiden kan alamaz", () => {
        const rhNegRecipients: BloodType[] = ["O_NEG", "A_NEG", "B_NEG", "AB_NEG"];
        const rhPosDonors: BloodType[] = ["O_POS", "A_POS", "B_POS", "AB_POS"];

        for (const recipient of rhNegRecipients) {
          for (const donor of rhPosDonors) {
            expect(
              isBloodTypeCompatible(recipient, donor),
              `Rh- alıcı (${recipient}), Rh+ vericiden (${donor}) kan ALAMAZ`,
            ).toBe(false);
          }
        }
      });

      it("ABO kuralı: A grubu alıcı B veya AB grubundan kan alamaz", () => {
        expect(isBloodTypeCompatible("A_POS", "B_POS")).toBe(false);
        expect(isBloodTypeCompatible("A_POS", "B_NEG")).toBe(false);
        expect(isBloodTypeCompatible("A_POS", "AB_POS")).toBe(false);
        expect(isBloodTypeCompatible("A_POS", "AB_NEG")).toBe(false);
        expect(isBloodTypeCompatible("A_NEG", "B_POS")).toBe(false);
        expect(isBloodTypeCompatible("A_NEG", "AB_NEG")).toBe(false);
      });

      it("ABO kuralı: B grubu alıcı A veya AB grubundan kan alamaz", () => {
        expect(isBloodTypeCompatible("B_POS", "A_POS")).toBe(false);
        expect(isBloodTypeCompatible("B_POS", "A_NEG")).toBe(false);
        expect(isBloodTypeCompatible("B_POS", "AB_POS")).toBe(false);
        expect(isBloodTypeCompatible("B_NEG", "A_NEG")).toBe(false);
        expect(isBloodTypeCompatible("B_NEG", "AB_NEG")).toBe(false);
      });
    });

    describe("Güvenlik, Değişmezlik ve Hata Yönetimi", () => {
      it("COMPATIBILITY sabiti donmuştur (Object.isFrozen)", () => {
        expect(Object.isFrozen(COMPATIBILITY)).toBe(true);
        for (const type of BLOOD_TYPES) {
          expect(Object.isFrozen(COMPATIBILITY[type])).toBe(true);
        }
      });

      it("getCompatibleDonorTypes dönen diziyi klonlar (orijinal matris korunur)", () => {
        const donors = getCompatibleDonorTypes("O_NEG");
        donors.push("AB_POS");
        expect(getCompatibleDonorTypes("O_NEG")).toEqual(["O_NEG"]);
      });

      it("isValidBloodType doğru şekilde tip doğrulaması yapar", () => {
        expect(isValidBloodType("A_POS")).toBe(true);
        expect(isValidBloodType("O_NEG")).toBe(true);
        expect(isValidBloodType("INVALID")).toBe(false);
        expect(isValidBloodType(null)).toBe(false);
        expect(isValidBloodType(123)).toBe(false);
      });

      it("tanımsız veya geçersiz kan grubunda Error fırlatır", () => {
        expect(() => getCompatibleDonorTypes("GECERSIZ" as BloodType)).toThrow(Error);
        expect(() => getCompatibleDonorTypes(123 as unknown as BloodType)).toThrow(TypeError);
        expect(() => getCompatibleDonorTypes(null as unknown as BloodType)).toThrow(TypeError);
      });
    });
  });

  // =========================================================================
  // 2. HAVERSINE MESAFE DOĞRULUĞU (M2)
  // =========================================================================
  describe("2. Haversine Kuş Uçuşu Mesafe Fonksiyonu", () => {
    it("Dünya yarıçapı R = 6371 km olarak tanımlıdır", () => {
      expect(EARTH_RADIUS_KM).toBe(6371);
    });

    it("derece - radyan dönüşümü toRadians doğru hesaplar", () => {
      expect(toRadians(0)).toBe(0);
      expect(toRadians(90)).toBeCloseTo(Math.PI / 2, 8);
      expect(toRadians(180)).toBeCloseTo(Math.PI, 8);
      expect(toRadians(360)).toBeCloseTo(2 * Math.PI, 8);
    });

    describe("Adana - Mersin Doğrulaması (GOREV_DAGILIMI.md Geçiş Kuralı 3)", () => {
      // Adana merkez: 36.9914, 35.3308
      // Mersin merkez: 36.8121, 34.6415
      const adana: Coordinates = { latitude: 36.9914, longitude: 35.3308 };
      const mersin: Coordinates = { latitude: 36.8121, longitude: 34.6415 };

      it("Adana merkez ile Mersin merkez arası kuş uçuşu ~64.5 km çıkmalıdır", () => {
        const distance = calculateDistance(adana, mersin);
        // ~64.458 km
        expect(distance).toBeGreaterThan(64.0);
        expect(distance).toBeLessThan(65.0);
        expect(Math.round(distance * 10) / 10).toBe(64.5);
      });

      it("decimals: 1 seçeneği ile tam 64.5 km döner", () => {
        const distanceRounded = calculateDistance(adana, mersin, { decimals: 1 });
        expect(distanceRounded).toBe(64.5);
      });

      it("decimals: 2 seçeneği ile 64.45 km hassas döner", () => {
        const distanceRounded = calculateDistance(adana, mersin, { decimals: 2 });
        expect(distanceRounded).toBe(64.45);
      });
    });

    describe("Temel Metrik Özellikleri", () => {
      const p1: Coordinates = { latitude: 37.0602, longitude: 35.3597 }; // Balcalı Hastanesi
      const p2: Coordinates = { latitude: 36.9864, longitude: 35.3353 }; // Taşköprü

      it("Özdeşlik: Aynı nokta arasındaki mesafe 0 olmalıdır", () => {
        expect(calculateDistance(p1, p1)).toBe(0);
        expect(calculateDistance(p2, p2)).toBe(0);
      });

      it("Simetri: A -> B mesafesi B -> A mesafesine eşit olmalıdır", () => {
        const d1 = calculateDistance(p1, p2);
        const d2 = calculateDistance(p2, p1);
        expect(d1).toBeCloseTo(d2, 8);
      });

      it("Üçgen eşitsizliği: d(A, C) <= d(A, B) + d(B, C) sağlanmalıdır", () => {
        const a: Coordinates = { latitude: 36.9914, longitude: 35.3308 }; // Adana
        const b: Coordinates = { latitude: 36.9178, longitude: 34.8943 }; // Tarsus
        const c: Coordinates = { latitude: 36.8121, longitude: 34.6415 }; // Mersin

        const dAC = calculateDistance(a, c);
        const dAB = calculateDistance(a, b);
        const dBC = calculateDistance(b, c);

        expect(dAC).toBeLessThanOrEqual(dAB + dBC + 0.0001);
      });

      it("haversineDistance fonksiyonu calculateDistance ile aynı sonucu verir", () => {
        expect(haversineDistance(p1, p2)).toBe(calculateDistance(p1, p2));
      });

      it("Balcalı Hastanesi ile Taşköprü arası mesafe yaklaşık 8-9 km olmalıdır", () => {
        const dist = calculateDistance(p1, p2, { decimals: 1 });
        expect(dist).toBeGreaterThanOrEqual(8.0);
        expect(dist).toBeLessThanOrEqual(9.5);
      });
    });

    describe("Mesafe Hata ve Sınır Değer Denetimleri", () => {
      const center: Coordinates = { latitude: 37.0, longitude: 35.0 };

      it("enlem [-90, 90] sınırları dışında RangeError fırlatır", () => {
        expect(() => calculateDistance({ latitude: 91, longitude: 35 }, center)).toThrow(
          RangeError,
        );
        expect(() => calculateDistance({ latitude: -90.1, longitude: 35 }, center)).toThrow(
          RangeError,
        );
      });

      it("boylam [-180, 180] sınırları dışında RangeError fırlatır", () => {
        expect(() => calculateDistance({ latitude: 37, longitude: 180.1 }, center)).toThrow(
          RangeError,
        );
        expect(() => calculateDistance({ latitude: 37, longitude: -181 }, center)).toThrow(
          RangeError,
        );
      });

      it("sayısal olmayan veya geçersiz koordinatta TypeError fırlatır", () => {
        expect(() =>
          calculateDistance({ latitude: "37" as unknown as number, longitude: 35 }, center),
        ).toThrow(TypeError);
        expect(() => calculateDistance({ latitude: 37, longitude: NaN }, center)).toThrow(
          TypeError,
        );
        expect(() => calculateDistance(null as unknown as Coordinates, center)).toThrow(TypeError);
      });
    });
  });

  // 3. YARIÇAP GENİŞLETME ALGORİTMASI (M3)

  describe("3. Kademeli Yarıçap Genişletme Algoritması (5 -> 10 -> 25 -> 50 km)", () => {
    it("yarıçap adımları RADIUS_STEPS = [5, 10, 25, 50] olarak tanımlıdır", () => {
      expect(RADIUS_STEPS).toEqual([5, 10, 25, 50]);
      expect(INITIAL_RADIUS_KM).toBe(5);
      expect(MAX_RADIUS_KM).toBe(50);
    });

    it("hedef bağışçı sayısı K = 3 × unitsNeeded doğru hesaplanır", () => {
      expect(calculateTargetDonorCount(1)).toBe(3);
      expect(calculateTargetDonorCount(2)).toBe(6);
      expect(calculateTargetDonorCount(3)).toBe(9);
      expect(calculateTargetDonorCount(5)).toBe(15);
    });

    it("geçersiz ünite sayısında calculateTargetDonorCount hata fırlatır", () => {
      expect(() => calculateTargetDonorCount(0)).toThrow(RangeError);
      expect(() => calculateTargetDonorCount(-1)).toThrow(RangeError);
      expect(() => calculateTargetDonorCount(2.5)).toThrow(RangeError);
      expect(() => calculateTargetDonorCount("2" as unknown as number)).toThrow(TypeError);
    });

    describe("determineSearchRadius ile Kademe Belirleme", () => {
      it("5 km içinde yeterli bağışçı (>= K) varsa 5 km'de durur", () => {
        // unitsNeeded = 1 -> K = 3
        const distances = [1.2, 2.5, 4.1, 8.0, 12.0];
        const radius = determineSearchRadius(distances, 1);
        expect(radius).toBe(5);
      });

      it("5 km'de yetersiz (< K), 10 km'de yeterli ise 10 km'ye genişler ve durur", () => {
        // unitsNeeded = 2 -> K = 6 (seed-data.ts örneği)
        // 5 km içinde 3 bağışçı, 10 km içinde 7 bağışçı
        const distances = [2.0, 3.5, 4.8, 6.2, 7.5, 8.9, 9.8, 15.0];
        const radius = determineSearchRadius(distances, 2);
        expect(radius).toBe(10);
      });

      it("10 km'de yetersiz, 25 km'de yeterli ise 25 km'ye genişler ve durur", () => {
        // unitsNeeded = 1 -> K = 3
        // 5 km'de 0, 10 km'de 1, 25 km'de 4 bağışçı
        const distances = [8.5, 12.0, 18.2, 22.0, 35.0];
        const radius = determineSearchRadius(distances, 1);
        expect(radius).toBe(25);
      });

      it("25 km'de yetersiz, 50 km'de yeterli ise 50 km'ye genişler", () => {
        // unitsNeeded = 1 -> K = 3
        const distances = [15.0, 28.0, 32.0, 45.0];
        const radius = determineSearchRadius(distances, 1);
        expect(radius).toBe(50);
      });

      it("50 km'de bile yeterli bağışçı bulunamazsa 50 km tavanında kalır (öteye gitmez)", () => {
        // unitsNeeded = 3 -> K = 9, toplam sadece 2 bağışçı var
        const distances = [12.0, 34.0];
        const radius = determineSearchRadius(distances, 3);
        expect(radius).toBe(50);
      });

      it("hiç aday yoksa (boş dizi) yine 50 km döner", () => {
        const radius = determineSearchRadius([], 1);
        expect(radius).toBe(50);
      });
    });

    describe("expandRadius Saf Fonksiyon Davranışı", () => {
      const mockCandidates = [
        { id: "d1", name: "Bağışçı 1", distanceKm: 2.1 },
        { id: "d2", name: "Bağışçı 2", distanceKm: 4.5 },
        { id: "d3", name: "Bağışçı 3", distanceKm: 6.8 },
        { id: "d4", name: "Bağışçı 4", distanceKm: 9.2 },
        { id: "d5", name: "Bağışçı 5", distanceKm: 18.0 },
        { id: "d6", name: "Bağışçı 6", distanceKm: 35.0 },
        { id: "d7", name: "Bağışçı 7", distanceKm: 55.0 }, // 50 km dışı, dahil edilmemeli
      ];

      it("1 ünite talepte (K=3) 5 km'de 2 aday (<3), 10 km'de 4 aday (>=3) olunca 10 km'de durur", () => {
        const result = expandRadius(mockCandidates, 1);

        expect(result.searchRadiusKm).toBe(10);
        expect(result.targetCount).toBe(3);
        expect(result.matchedCandidates).toHaveLength(4);
        expect(result.matchedCandidates.map((c) => c.id)).toEqual(["d1", "d2", "d3", "d4"]);
      });

      it("sonuçlar her zaman mesafeye göre artan sırada (küçükten büyüğe) sıralanır", () => {
        const unordered = [
          { id: "c", distanceKm: 8.5 },
          { id: "a", distanceKm: 1.2 },
          { id: "b", distanceKm: 4.0 },
        ];
        const result = expandRadius(unordered, 1);
        expect(result.matchedCandidates.map((c) => c.id)).toEqual(["a", "b", "c"]);
      });

      it("50 km'den uzaktaki adaylar asla eşleşme sonucuna alınmaz", () => {
        const farCandidates = [
          { id: "far1", distanceKm: 50.1 },
          { id: "far2", distanceKm: 75.0 },
        ];
        const result = expandRadius(farCandidates, 1);
        expect(result.searchRadiusKm).toBe(50);
        expect(result.matchedCandidates).toHaveLength(0);
        expect(result.totalAvailableWithinMaxRadius).toBe(0);
      });

      it("orijinal girdi dizisini değiştirmez (pure function - immutability)", () => {
        const copy = [...mockCandidates];
        expandRadius(mockCandidates, 1);
        expect(mockCandidates).toEqual(copy);
      });

      it("filterByRadius belirli bir yarıçap içindekileri mesafeye göre sıralı döner", () => {
        const filtered = filterByRadius(mockCandidates, 10);
        expect(filtered).toHaveLength(4);
        expect(filtered.every((c) => c.distanceKm <= 10)).toBe(true);
        expect(filtered[0].distanceKm).toBeLessThanOrEqual(filtered[1].distanceKm);
      });
    });

    describe("Yarıçap Hata ve Sınır Kontrolleri", () => {
      it("dizi olmayan girdi durumunda TypeError fırlatır", () => {
        expect(() => expandRadius(null as unknown as [], 1)).toThrow(TypeError);
        expect(() => expandRadius({} as unknown as [], 1)).toThrow(TypeError);
      });

      it("geçersiz distanceKm değerinde TypeError fırlatır", () => {
        expect(() => expandRadius([{ distanceKm: -5 }], 1)).toThrow(TypeError);
        expect(() => expandRadius([{ distanceKm: NaN }], 1)).toThrow(TypeError);
        expect(() => expandRadius([{ distanceKm: "10" as unknown as number }], 1)).toThrow(
          TypeError,
        );
      });
    });
  });

  // =========================================================================
  // 4. FINDMATCHES ANA FONKSİYONU (M4)
  // =========================================================================
  describe("4. findMatches Ana Eşleştirme Fonksiyonu (M4)", () => {
    const adanaRequest: MatchRequestInput = {
      patientBloodType: "A_POS",
      unitsNeeded: 2, // K = 6 hedef bağışçı
      latitude: 36.9914,
      longitude: 35.3308,
    };

    const mockDonors: DonorCandidate[] = [
      { id: "1", bloodType: "A_POS", latitude: 36.998, longitude: 35.328, isAvailable: true }, // ~0.8 km
      { id: "2", bloodType: "O_NEG", latitude: 37.01, longitude: 35.32, isAvailable: true }, // ~2.3 km
      { id: "3", bloodType: "B_POS", latitude: 36.995, longitude: 35.33, isAvailable: true }, // Uyumsuz
      { id: "4", bloodType: "A_POS", latitude: 37.005, longitude: 35.335, isAvailable: false }, // Müsait değil
      { id: "5", bloodType: "A_NEG", latitude: 37.05, longitude: 35.35, isAvailable: true }, // ~6.7 km
      { id: "6", bloodType: "O_POS", latitude: 37.06, longitude: 35.36, isAvailable: true }, // ~8.1 km
      { id: "7", bloodType: "A_POS", latitude: 37.04, longitude: 35.28, isAvailable: true }, // ~7.1 km
      { id: "8", bloodType: "A_POS", latitude: 37.065, longitude: 35.34, isAvailable: true }, // ~8.3 km
    ];

    it("uyumsuz veya müsait olmayan bağışçıları eler", () => {
      const res = findMatches(adanaRequest, mockDonors);
      const ids = res.matches.map((m) => m.donor.id);
      expect(ids).not.toContain("3"); // B_POS uyumsuz
      expect(ids).not.toContain("4"); // isAvailable=false
    });

    it("yeterli bağışçı bulunca uygun yarıçapta durur (K=6 -> 10 km)", () => {
      const res = findMatches(adanaRequest, mockDonors);
      expect(res.searchRadiusKm).toBe(10);
      expect(res.matches.length).toBe(6);
    });

    it("puana göre azalan sırada sıralar ve 1'den başlayan rank atar", () => {
      const res = findMatches(adanaRequest, mockDonors);
      for (let i = 0; i < res.matches.length - 1; i++) {
        expect(res.matches[i].score).toBeGreaterThanOrEqual(res.matches[i + 1].score);
        expect(res.matches[i].rank).toBe(i + 1);
        expect(res.matches[i].distanceSource).toBe("haversine");
      }
    });

    it("0- alıcı için yalnızca 0- bağışçıları döndürür", () => {
      const res = findMatches(
        { ...adanaRequest, patientBloodType: "O_NEG", unitsNeeded: 1 },
        mockDonors,
      );
      expect(res.matches).toHaveLength(1);
      expect(res.matches[0].donor.id).toBe("2");
    });
  });
});
