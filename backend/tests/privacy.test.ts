import { describe, expect, it } from "vitest";
import { COORDINATE_STEP_DEG, maskLocation, roundCoordinate } from "../src/services/privacy.ts";

describe("Gizlilik servisi (B12): roundCoordinate ve maskLocation", () => {
  it("koordinatları 0.005 adımına göre en yakın değere yuvarlar", () => {
    // 37.0017 / 0.005 = 7400.34 -> 7400 -> 37.0
    expect(roundCoordinate(37.0017)).toBe(37.0);

    // 37.0031 / 0.005 = 7400.62 -> 7401 -> 37.005
    expect(roundCoordinate(37.0031)).toBe(37.005);

    // 35.3289 / 0.005 = 7065.78 -> 7066 -> 35.33
    expect(roundCoordinate(35.3289)).toBe(35.33);

    // Tam adım katı değişmez
    expect(roundCoordinate(37.05)).toBe(37.05);
  });

  it("özel adım değeri verildiğinde o adıma göre yuvarlar", () => {
    expect(roundCoordinate(37.1234, 0.01)).toBe(37.12);
    expect(roundCoordinate(37.1284, 0.01)).toBe(37.13);
  });

  it("maskLocation hem enlem hem boylamı maskeler", () => {
    const masked = maskLocation({ latitude: 37.0017, longitude: 35.3289 });
    expect(masked).toEqual({
      latitude: 37.0,
      longitude: 35.33,
    });
  });

  it("COORDINATE_STEP_DEG 0.005 derecedir (~500 metre)", () => {
    expect(COORDINATE_STEP_DEG).toBe(0.005);
  });
});
