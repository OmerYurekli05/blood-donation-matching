import { describe, expect, it } from "vitest";
import {
  createRequestSchema,
  registerSchema,
  respondMatchQuerySchema,
  respondMatchSchema,
  updateAvailabilitySchema,
  updateDonorProfileSchema,
} from "./schemas.ts";

describe("registerSchema", () => {
  const base = { name: "Ayşe Yılmaz", email: " Ayse@Example.com ", password: "Guclu.Sifre1" };

  it("bağışçıyı donor nesnesiyle kabul eder ve e-postayı küçültür", () => {
    const r = registerSchema.parse({
      ...base,
      role: "donor",
      donor: { bloodType: "O_NEG", latitude: 37.0017, longitude: 35.3289 },
    });
    expect(r.email).toBe("ayse@example.com");
  });

  it("bağışçı donor nesnesi olmadan reddedilir", () => {
    expect(registerSchema.safeParse({ ...base, role: "donor" }).success).toBe(false);
  });

  it("talep eden donor nesnesi gönderemez", () => {
    const r = registerSchema.safeParse({
      ...base,
      role: "requester",
      donor: { bloodType: "O_NEG", latitude: 37, longitude: 35 },
    });
    expect(r.success).toBe(false);
  });

  it("admin rolüyle kayıt olunamaz", () => {
    expect(registerSchema.safeParse({ ...base, role: "admin" }).success).toBe(false);
  });
});

describe("createRequestSchema", () => {
  const valid = {
    patientBloodType: "A_POS",
    unitsNeeded: 2,
    hospitalName: "Balcalı Hastanesi",
    latitude: 37.0602,
    longitude: 35.3597,
    urgency: "critical",
  };

  it("geçerli talebi kabul eder", () => {
    expect(createRequestSchema.safeParse(valid).success).toBe(true);
  });

  it("0 üniteyi Türkçe mesajla reddeder", () => {
    const r = createRequestSchema.safeParse({ ...valid, unitsNeeded: 0 });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("En az 1 ünite olmalı.");
  });

  it("gösterim biçimindeki kan grubunu ('A+') reddeder", () => {
    expect(createRequestSchema.safeParse({ ...valid, patientBloodType: "A+" }).success).toBe(false);
  });
});

describe("updateDonorProfileSchema", () => {
  it("tek bir geçerli alanı kabul eder", () => {
    expect(updateDonorProfileSchema.safeParse({ name: "  Yeni Ad  " }).success).toBe(true);
    expect(updateDonorProfileSchema.safeParse({ bloodType: "O_NEG" }).success).toBe(true);
    expect(
      updateDonorProfileSchema.safeParse({ phone: null, lastDonationDate: null }).success,
    ).toBe(true);
  });

  it("boş nesneyi reddeder", () => {
    const r = updateDonorProfileSchema.safeParse({});
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("En az bir alan gönderilmelidir.");
  });

  it("bilinmeyen alanları (strictObject) reddeder", () => {
    expect(updateDonorProfileSchema.safeParse({ email: "a@b.com" }).success).toBe(false);
    expect(updateDonorProfileSchema.safeParse({ isAvailable: false }).success).toBe(false);
  });
});

describe("updateAvailabilitySchema", () => {
  it("boolean isAvailable değerini kabul eder", () => {
    expect(updateAvailabilitySchema.safeParse({ isAvailable: true }).success).toBe(true);
    expect(updateAvailabilitySchema.safeParse({ isAvailable: false }).success).toBe(true);
  });

  it("boolean olmayan veya ek alan içeren gövdeyi reddeder", () => {
    expect(updateAvailabilitySchema.safeParse({}).success).toBe(false);
    expect(updateAvailabilitySchema.safeParse({ isAvailable: "true" }).success).toBe(false);
    expect(updateAvailabilitySchema.safeParse({ isAvailable: true, extra: 1 }).success).toBe(false);
  });
});

describe("respondMatchSchema ve respondMatchQuerySchema", () => {
  it("accept ve decline yanıtlarını kabul eder", () => {
    expect(respondMatchSchema.safeParse({ answer: "accept" }).success).toBe(true);
    expect(respondMatchSchema.safeParse({ answer: "decline" }).success).toBe(true);
    expect(
      respondMatchQuerySchema.safeParse({ token: "imzali.jwt.token", answer: "accept" }).success,
    ).toBe(true);
  });

  it("geçersiz answer, eksik token veya ek alanları reddeder", () => {
    expect(respondMatchSchema.safeParse({ answer: "maybe" }).success).toBe(false);
    expect(respondMatchSchema.safeParse({ answer: "accept", extra: true }).success).toBe(false);
    expect(respondMatchQuerySchema.safeParse({ token: "", answer: "accept" }).success).toBe(false);
    expect(respondMatchQuerySchema.safeParse({ token: "abc", answer: "invalid" }).success).toBe(
      false,
    );
  });
});
