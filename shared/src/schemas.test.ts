import { describe, expect, it } from "vitest";
import { createRequestSchema, registerSchema } from "./schemas.ts";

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
