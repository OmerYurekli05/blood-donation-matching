import { describe, expect, it } from "vitest";
import {
  BLOOD_TYPES,
  DISTANCE_SOURCES,
  GENDERS,
  MATCH_STATUSES,
  REQUEST_STATUSES,
  ROLES,
  URGENCIES,
} from "@bdm/shared";
import {
  BloodType,
  DistanceSource,
  Gender,
  MatchStatus,
  RequestStatus,
  Role,
  Urgency,
} from "../src/generated/prisma/enums.ts";

// Veritabanı enum'ları ile shared/ içindeki API enum'ları ayrılırsa bu test kırılır.
describe("Prisma enum'ları shared/ ile aynı", () => {
  it.each([
    ["BloodType", BloodType, BLOOD_TYPES],
    ["Role", Role, ROLES],
    ["Gender", Gender, GENDERS],
    ["Urgency", Urgency, URGENCIES],
    ["RequestStatus", RequestStatus, REQUEST_STATUSES],
    ["MatchStatus", MatchStatus, MATCH_STATUSES],
    ["DistanceSource", DistanceSource, DISTANCE_SOURCES],
  ])("%s", (_name, prismaEnum, sharedValues) => {
    expect(Object.values(prismaEnum)).toEqual([...sharedValues]);
  });
});
