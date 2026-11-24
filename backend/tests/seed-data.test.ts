import { describe, expect, it } from "vitest";
import { BLOOD_TYPES, registerSchema } from "@bdm/shared";
import {
  ADMIN_USER,
  DEMO_REQUESTER,
  SEED_CENTER,
  SEED_DONORS,
  SEED_EMAIL_DOMAIN,
  SEED_PASSWORD,
} from "../prisma/seed-data.ts";

// Kuş uçuşu mesafe (km). Eşleştirme motorunun Haversine'i (M2) gelince onunla değiştirilebilir.
function distanceKm(a: { latitude: number; longitude: number }) {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(a.latitude - SEED_CENTER.latitude);
  const dLon = rad(a.longitude - SEED_CENTER.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(SEED_CENTER.latitude)) * Math.cos(rad(a.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

describe("seed verisi (M6)", () => {
  it("20 bağışçı var ve her biri kayıt şemasından (docs/API.md) geçer", () => {
    expect(SEED_DONORS).toHaveLength(20);
    for (const { isAvailable: _isAvailable, ...d } of SEED_DONORS) {
      const { name, email, phone, ...donor } = d;
      const result = registerSchema.safeParse({
        name,
        email,
        phone,
        password: SEED_PASSWORD,
        role: "donor",
        donor,
      });
      expect(result.error?.issues ?? [], email).toEqual([]);
    }
    expect(
      registerSchema.safeParse({ ...DEMO_REQUESTER, password: SEED_PASSWORD, role: "requester" })
        .success,
    ).toBe(true);
  });

  it("her kan grubundan en az 2 bağışçı var", () => {
    for (const type of BLOOD_TYPES) {
      expect(SEED_DONORS.filter((d) => d.bloodType === type).length, type).toBeGreaterThanOrEqual(
        2,
      );
    }
  });

  it("e-postalar benzersiz, küçük harfli ve seed alan adında", () => {
    const emails = [DEMO_REQUESTER.email, ...SEED_DONORS.map((d) => d.email)];
    expect(new Set(emails).size).toBe(emails.length);
    for (const email of emails) {
      expect(email).toBe(email.toLowerCase());
      expect(email.endsWith(`@${SEED_EMAIL_DOMAIN}`)).toBe(true);
    }
  });

  it("bütün bağışçılar 50 km içinde ve yarıçapın her kademesinde bağışçı var", () => {
    const distances = SEED_DONORS.map(distanceKm);
    expect(Math.max(...distances)).toBeLessThanOrEqual(50);
    const bands: [number, number][] = [
      [0, 5],
      [5, 10],
      [10, 25],
      [25, 50],
    ];
    for (const [min, max] of bands) {
      expect(
        distances.some((d) => d > min && d <= max),
        `${min}-${max} km`,
      ).toBe(true);
    }
  });

  it("uygunluk süzgecini denemek için müsait olmayan bağışçı da var", () => {
    expect(SEED_DONORS.some((d) => !d.isAvailable)).toBe(true);
    expect(SEED_DONORS.filter((d) => d.isAvailable).length).toBeGreaterThanOrEqual(18);
  });

  it("admin hesabı seed alan adında (B13); kayıt formundan admin açılamaz", () => {
    expect(ADMIN_USER.email).toBe(`admin@${SEED_EMAIL_DOMAIN}`);
    expect(
      registerSchema.safeParse({ ...ADMIN_USER, password: SEED_PASSWORD, role: "admin" }).success,
    ).toBe(false);
  });
});
