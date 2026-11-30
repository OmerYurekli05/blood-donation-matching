import { describe, expect, it } from "vitest";
import {
  createRequestSchema,
  phoneSchema,
  registerSchema,
  respondMatchQuerySchema,
  respondMatchSchema,
  updateAvailabilitySchema,
  updateDonorProfileSchema,
  updateMatchStatusSchema,
  updateRequestStatusSchema,
} from "./schemas.ts";

describe("phoneSchema (B18)", () => {
  it.each([
    ["05551112233", "+905551112233"],
    ["0555 111 22 33", "+905551112233"],
    ["5551112233", "+905551112233"],
    ["555-111.22.33", "+905551112233"],
    ["905551112233", "+905551112233"],
    ["+905551112233", "+905551112233"],
    ["+90 (555) 111-22 33", "+905551112233"],
    ["0(532) 444 55 66", "+905324445566"],
  ])("'%s' biçimini '%s' olarak dönüştürür", (input, expected) => {
    expect(phoneSchema.parse(input)).toBe(expected);
  });

  it.each([
    "",
    "   ",
    "0212 111 22 33",
    "0555 111 22 3",
    "0555 111 22 333",
    "+05551112233",
    "+15551112233",
    "0555abc2233",
  ])("geçersiz telefon '%s' için Türkçe hata döner", (invalid) => {
    const r = phoneSchema.safeParse(invalid);
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("Telefon numarası 05XX XXX XX XX biçiminde olmalı.");
  });
});

describe("registerSchema", () => {
  const base = { name: "Ayşe Yılmaz", email: " Ayse@Example.com ", password: "Guclu.Sifre1" };

  it("bağışçıyı telefon ve donor nesnesiyle kabul eder, e-postayı küçültüp telefonu +90 biçimine çevirir", () => {
    const r = registerSchema.parse({
      ...base,
      phone: "0555 111 22 33",
      role: "donor",
      donor: { bloodType: "O_NEG", latitude: 37.0017, longitude: 35.3289 },
    });
    expect(r.email).toBe("ayse@example.com");
    expect(r.phone).toBe("+905551112233");
  });

  it("bağışçı telefon olmadan reddedilir (B18)", () => {
    const r = registerSchema.safeParse({
      ...base,
      role: "donor",
      donor: { bloodType: "O_NEG", latitude: 37.0017, longitude: 35.3289 },
    });
    expect(r.success).toBe(false);
  });

  it("talep eden telefon olmadan kabul edilir (B18)", () => {
    const r = registerSchema.safeParse({ ...base, role: "requester" });
    expect(r.success).toBe(true);
  });

  it("bağışçı donor nesnesi olmadan reddedilir", () => {
    expect(registerSchema.safeParse({ ...base, phone: "05551112233", role: "donor" }).success).toBe(
      false,
    );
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

describe("updateRequestStatusSchema (B11)", () => {
  it("fulfilled ve cancelled durumlarını kabul eder", () => {
    expect(updateRequestStatusSchema.safeParse({ status: "fulfilled" }).success).toBe(true);
    expect(updateRequestStatusSchema.safeParse({ status: "cancelled" }).success).toBe(true);
  });

  it("open, expired veya geçersiz durumları ve ek alanları reddeder", () => {
    expect(updateRequestStatusSchema.safeParse({ status: "open" }).success).toBe(false);
    expect(updateRequestStatusSchema.safeParse({ status: "expired" }).success).toBe(false);
    expect(updateRequestStatusSchema.safeParse({ status: "invalid" }).success).toBe(false);
    expect(updateRequestStatusSchema.safeParse({ status: "fulfilled", extra: 123 }).success).toBe(
      false,
    );
  });
});

describe("updateDonorProfileSchema", () => {
  it("tek bir geçerli alanı kabul eder ve telefonu +90 biçimine çevirir", () => {
    expect(updateDonorProfileSchema.safeParse({ name: "  Yeni Ad  " }).success).toBe(true);
    expect(updateDonorProfileSchema.safeParse({ bloodType: "O_NEG" }).success).toBe(true);
    expect(updateDonorProfileSchema.safeParse({ lastDonationDate: null }).success).toBe(true);
    const parsed = updateDonorProfileSchema.parse({ phone: "0555 222 33 44" });
    expect(parsed.phone).toBe("+905552223344");
  });

  it("bağışçı profilinde geçersiz telefonu veya null telefonu reddeder (B18)", () => {
    expect(updateDonorProfileSchema.safeParse({ phone: null }).success).toBe(false);
    expect(updateDonorProfileSchema.safeParse({ phone: "0212 111 22 33" }).success).toBe(false);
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

describe("updateMatchStatusSchema (M8)", () => {
  it("yalnızca status: 'donated' gövdesini kabul eder", () => {
    expect(updateMatchStatusSchema.safeParse({ status: "donated" }).success).toBe(true);
    expect(updateMatchStatusSchema.safeParse({ status: "accepted" }).success).toBe(false);
    expect(updateMatchStatusSchema.safeParse({}).success).toBe(false);
    expect(updateMatchStatusSchema.safeParse({ status: "donated", extra: 1 }).success).toBe(false);
  });
});
