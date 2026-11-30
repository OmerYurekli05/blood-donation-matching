import { describe, expect, it } from "vitest";
import {
  findMatches,
  type BloodType,
  type DonorCandidate,
  type MatchRequestInput,
} from "../src/services/matching/index.ts";

/**
 * M4: findMatches Ana Fonksiyonu Birim Testleri (matcher.test.ts)
 *
 * Eşleştirme hattı kuralları:
 * 1. Kan grubu uyumluluk matrisi (M1)
 * 2. Müsaitlik kontrolü (isAvailable = true)
 * 3. Haversine mesafe hesabı (M2)
 * 4. Kademeli yarıçap genişletme (M3: 5 -> 10 -> 25 -> 50 km, K = 3 × unitsNeeded)
 * 5. Puana göre azalan sırada sıralama ve rank (1, 2, 3...) verme
 * 6. Saf fonksiyon: girdi dizisini ve nesnelerini mutasyona uğratmaz
 */

describe("M4: findMatches Eşleştirme Motoru Ana Fonksiyonu", () => {
  // Adana merkez: 36.9914, 35.3308
  const baseRequest: MatchRequestInput = {
    patientBloodType: "A_POS",
    unitsNeeded: 2, // K = 6 hedef bağışçı
    latitude: 36.9914,
    longitude: 35.3308,
  };

  // Çeşitli konumlarda ve kan gruplarında test bağışçıları
  const sampleDonors: DonorCandidate[] = [
    // 5 km içi (Adana Seyhan / Yüreğir)
    {
      id: "d1",
      bloodType: "A_POS", // Uyumlu
      latitude: 36.998,
      longitude: 35.328, // ~0.8 km
      isAvailable: true,
      name: "Ali",
    },
    {
      id: "d2",
      bloodType: "O_NEG", // Uyumlu (evrensel verici)
      latitude: 37.01,
      longitude: 35.32, // ~2.3 km
      isAvailable: true,
      name: "Ayşe",
    },
    {
      id: "d3_unavail",
      bloodType: "A_POS", // Uyumlu ama müsait DEĞİL
      latitude: 37.005,
      longitude: 35.335, // ~1.6 km
      isAvailable: false,
      name: "Mehmet (Müsait Değil)",
    },
    {
      id: "d4_incomp",
      bloodType: "B_POS", // UYUMSUZ (A+ hastaya B+ veremez)
      latitude: 36.995,
      longitude: 35.33, // ~0.4 km çok yakın ama uyumsuz
      isAvailable: true,
      name: "Can (Uyumsuz)",
    },
    // 10 km içi (Çukurova / Sarıçam)
    {
      id: "d5",
      bloodType: "A_NEG", // Uyumlu
      latitude: 37.05,
      longitude: 35.35, // ~6.7 km
      isAvailable: true,
      name: "Fatma",
    },
    {
      id: "d6",
      bloodType: "O_POS", // Uyumlu
      latitude: 37.06,
      longitude: 35.36, // ~8.1 km
      isAvailable: true,
      name: "Burak",
    },
    {
      id: "d7",
      bloodType: "A_POS", // Uyumlu
      latitude: 37.04,
      longitude: 35.28, // ~7.1 km
      isAvailable: true,
      name: "Zeynep",
    },
    {
      id: "d8",
      bloodType: "A_POS", // Uyumlu
      latitude: 37.065,
      longitude: 35.34, // ~8.3 km
      isAvailable: true,
      name: "Emre",
    },
    // 25 km içi (Ceyhan yolu / Tarsus doğusu)
    {
      id: "d9",
      bloodType: "A_POS", // Uyumlu
      latitude: 36.95,
      longitude: 35.15, // ~16.8 km
      isAvailable: true,
      name: "Deniz",
    },
    // 50 km dışı (Mersin merkez ~64.5 km)
    {
      id: "d10_far",
      bloodType: "A_POS", // Uyumlu ama >50 km
      latitude: 36.8121,
      longitude: 34.6415, // ~64.5 km
      isAvailable: true,
      name: "Mersinli Bağışçı",
    },
  ];

  describe("Temel Eşleştirme ve Süzme Kuralları", () => {
    it("müsait olmayan (isAvailable=false) bağışçıları asla eşleştirmeye dahil etmez", () => {
      const result = findMatches(baseRequest, sampleDonors);
      const matchedIds = result.matches.map((m) => m.donor.id);
      expect(matchedIds).not.toContain("d3_unavail");
    });

    it("uyumsuz kan grubundaki bağışçıları, ne kadar yakın olurlarsa olsunlar eler", () => {
      const result = findMatches(baseRequest, sampleDonors);
      const matchedIds = result.matches.map((m) => m.donor.id);
      // d4_incomp 0.4 km mesafede ancak B_POS olduğu için A_POS alıcıya veremez
      expect(matchedIds).not.toContain("d4_incomp");
    });

    it("50 km tavan mesafesinin dışındaki bağışçıları eşleştirmeye dahil etmez", () => {
      const result = findMatches(baseRequest, sampleDonors);
      const matchedIds = result.matches.map((m) => m.donor.id);
      expect(matchedIds).not.toContain("d10_far");
    });

    it("adayları puana göre sıralar ve tam kan grubu uyumuna öncelik verir", () => {
      const result = findMatches(baseRequest, sampleDonors);
      expect(result.matches.map((m) => m.donor.id)).toEqual(["d1", "d2", "d7", "d8", "d5", "d6"]);

      for (let i = 0; i < result.matches.length - 1; i++) {
        expect(result.matches[i].score).toBeGreaterThanOrEqual(result.matches[i + 1].score);
      }
    });

    it("uygun olmayan adayları eler ve geçmiş kabul oranını puana katar", () => {
      const candidate = { ...sampleDonors[0], ...baseRequest, bloodType: "A_POS" } as const;
      const result = findMatches(
        baseRequest,
        [
          { ...candidate, id: "new" },
          { ...candidate, id: "accepted", responseRate: 1 },
          { ...candidate, id: "declined", responseRate: 0 },
          { ...candidate, id: "recent", gender: "female", lastDonationDate: "2026-09-01" },
          { ...candidate, id: "underage", birthDate: "2010-01-01" },
        ],
        { today: new Date("2026-11-30T12:00:00Z") },
      );

      expect(result.matches.map(({ donor, score }) => [donor.id, score])).toEqual([
        ["accepted", 1],
        ["new", 0.925],
        ["declined", 0.85],
      ]);
    });

    it("60 gün önce bağış yapan erkeği eler ve aynı mesafede tam kan grubuna öncelik verir", () => {
      const candidate = { ...sampleDonors[0], gender: "male" };
      const result = findMatches(
        baseRequest,
        [
          { ...candidate, id: "universal", bloodType: "O_NEG" },
          { ...candidate, id: "recent", lastDonationDate: "2026-10-01" },
          { ...candidate, id: "exact", lastDonationDate: "2026-08-22" },
        ],
        { today: new Date("2026-11-30") },
      );
      expect(result.matches.map(({ donor }) => donor.id)).toEqual(["exact", "universal"]);
    });

    it("puan eşitliğinde daha yakın bağışçıya öncelik verir", () => {
      const candidate = { ...sampleDonors[0], latitude: 0, longitude: 0 };
      const result = findMatches({ ...baseRequest, latitude: 0, longitude: 0 }, [
        { ...candidate, id: "far", latitude: 0.01, responseRate: 0.5888 },
        { ...candidate, id: "near" },
      ]);

      expect(result.matches.map(({ score }) => score)).toEqual([0.925, 0.925]);
      expect(result.matches.map(({ donor }) => donor.id)).toEqual(["near", "far"]);
    });

    it("derecelendirme (rank) 1'den başlar ve ardışık artar", () => {
      const result = findMatches(baseRequest, sampleDonors);
      result.matches.forEach((m, idx) => {
        expect(m.rank).toBe(idx + 1);
        expect(m.distanceSource).toBe("haversine");
      });
    });
  });

  describe("Kademeli Yarıçap Genişletme Davranışı (M3 Entegrasyonu)", () => {
    it("1 ünite talepte (K = 3 hedef), 5 km içinde 2 bağışçı olduğunda 10 km'ye genişler", () => {
      // 1 ünite -> K = 3
      // 5 km içinde uyumlu ve müsait 2 bağışçı var: d1 (~0.8km), d2 (~2.3km) (< 3)
      // 10 km kademesinde toplam 6 bağışçı var (>= 3) -> 10 km'de durur
      const singleUnitRequest: MatchRequestInput = {
        ...baseRequest,
        unitsNeeded: 1,
      };

      const result = findMatches(singleUnitRequest, sampleDonors);
      expect(result.targetCount).toBe(3);
      expect(result.searchRadiusKm).toBe(10);
      expect(result.matches.length).toBe(6);
      expect(result.matches[0].donor.id).toBe("d1");
      expect(result.matches[1].donor.id).toBe("d2");
    });

    it("5 km içinde yeterli (>= K) bağışçı varsa 5 km'de durur ve öteye genişlemez", () => {
      // 1 ünite -> K = 3
      // 5 km içine 3. bir uyumlu bağışçı ekleyelim
      const donorsWithThreeClose: DonorCandidate[] = [
        ...sampleDonors,
        {
          id: "d_close3",
          bloodType: "A_POS",
          latitude: 36.993,
          longitude: 35.332, // ~0.2 km
          isAvailable: true,
        },
      ];

      const result = findMatches({ ...baseRequest, unitsNeeded: 1 }, donorsWithThreeClose);
      expect(result.searchRadiusKm).toBe(5);
      expect(result.matches.every((m) => m.distanceKm <= 5)).toBe(true);
      expect(result.matches.length).toBeGreaterThanOrEqual(3);
    });

    it("yeterli bağışçı bulunamadığında 50 km tavanında durur ve mevcutları döner", () => {
      // 5 ünite -> K = 15 hedef, ancak listede 50 km içinde sadece 7 uyumlu bağışçı var
      const highRequest: MatchRequestInput = {
        ...baseRequest,
        unitsNeeded: 5,
      };

      const result = findMatches(highRequest, sampleDonors);
      expect(result.targetCount).toBe(15);
      expect(result.searchRadiusKm).toBe(50);
      expect(result.matches.length).toBe(7); // 50 km içindeki tüm uyumlu bağışçılar
    });
  });

  describe("Özel Kan Grubu Senaryoları", () => {
    it("0- (O_NEG) alıcı için yalnızca 0- bağışçıları bulur", () => {
      const oNegRequest: MatchRequestInput = {
        ...baseRequest,
        patientBloodType: "O_NEG",
        unitsNeeded: 1,
      };

      const result = findMatches(oNegRequest, sampleDonors);
      // sampleDonors içinde sadece d2 (O_NEG) uyumludur
      expect(result.matches.length).toBe(1);
      expect(result.matches[0].donor.bloodType).toBe("O_NEG");
      expect(result.matches[0].donor.id).toBe("d2");
    });

    it("AB+ (AB_POS) alıcı evrensel alıcıdır, tüm uyumlu grupları mesafeye göre listeler", () => {
      const abPosRequest: MatchRequestInput = {
        ...baseRequest,
        patientBloodType: "AB_POS",
        unitsNeeded: 2,
      };

      const result = findMatches(abPosRequest, sampleDonors);
      // B_POS olan d4_incomp da dahil olmalıdır çünkü AB+ alıcı B+'dan alabilir!
      const matchedIds = result.matches.map((m) => m.donor.id);
      expect(matchedIds).toContain("d4_incomp");
      expect(result.matches[0].donor.id).toBe("d4_incomp"); // 0.4 km ile en yakını
    });
  });

  describe("Sınır Durumlar ve Hata Yönetimi", () => {
    it("boş bağışçı dizisi verildiğinde hata vermez, boş liste ve 50 km yarıçap döner", () => {
      const result = findMatches(baseRequest, []);
      expect(result.searchRadiusKm).toBe(50);
      expect(result.matches).toEqual([]);
      expect(result.totalExamined).toBe(0);
      expect(result.totalCompatible).toBe(0);
    });

    it("hiçbir bağışçı uyumlu olmadığında boş liste ve 50 km döner", () => {
      const incompatibleDonors: DonorCandidate[] = [
        { id: "1", bloodType: "B_POS", latitude: 37.0, longitude: 35.3, isAvailable: true },
        { id: "2", bloodType: "AB_POS", latitude: 37.0, longitude: 35.3, isAvailable: true },
      ];
      // 0- hasta için B+ ve AB+ uyumsuzdur
      const result = findMatches(
        { ...baseRequest, patientBloodType: "O_NEG", unitsNeeded: 1 },
        incompatibleDonors,
      );
      expect(result.matches).toHaveLength(0);
      expect(result.searchRadiusKm).toBe(50);
    });

    it("orijinal girdi dizisini mutasyona uğratmaz (immutability)", () => {
      const donorsCopy = sampleDonors.map((d) => ({ ...d }));
      findMatches(baseRequest, sampleDonors);
      expect(sampleDonors).toEqual(donorsCopy);
    });

    it("geçersiz hasta kan grubunda TypeError fırlatır", () => {
      expect(() =>
        findMatches(
          { ...baseRequest, patientBloodType: "INVALID" as unknown as BloodType },
          sampleDonors,
        ),
      ).toThrow(TypeError);
    });

    it("geçersiz ünite sayısında RangeError veya TypeError fırlatır", () => {
      expect(() => findMatches({ ...baseRequest, unitsNeeded: 0 }, sampleDonors)).toThrow(
        RangeError,
      );
      expect(() => findMatches({ ...baseRequest, unitsNeeded: -2 }, sampleDonors)).toThrow(
        RangeError,
      );
      expect(() =>
        findMatches({ ...baseRequest, unitsNeeded: "2" as unknown as number }, sampleDonors),
      ).toThrow(RangeError);
    });

    it("sınır dışı talep koordinatlarında RangeError fırlatır", () => {
      expect(() => findMatches({ ...baseRequest, latitude: 95 }, sampleDonors)).toThrow(RangeError);
      expect(() => findMatches({ ...baseRequest, longitude: -185 }, sampleDonors)).toThrow(
        RangeError,
      );
    });

    it("dizi olmayan bağışçı girdisinde TypeError fırlatır", () => {
      expect(() => findMatches(baseRequest, null as unknown as [])).toThrow(TypeError);
      expect(() => findMatches(baseRequest, {} as unknown as [])).toThrow(TypeError);
    });
  });
});
