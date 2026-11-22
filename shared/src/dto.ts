import type {
  BloodType,
  DistanceSource,
  Gender,
  MatchStatus,
  RequestStatus,
  Role,
  Urgency,
} from "./enums.ts";

// Yanıt gövdelerinin tipleri. Tarihler ISO 8601 metni, id'ler cuid metni.
// Kaynak: docs/API.md.

export interface DonorDto {
  bloodType: BloodType;
  latitude: number;
  longitude: number;
  isAvailable: boolean;
  gender: Gender | null;
  birthDate: string | null;
  lastDonationDate: string | null;
}

export interface UserDto {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  createdAt: string;
  donor: DonorDto | null;
}

export interface AuthResponse {
  token: string;
  user: UserDto;
}

export interface MeResponse {
  user: UserDto;
}

export interface BloodRequestDto {
  id: string;
  patientBloodType: BloodType;
  unitsNeeded: number;
  hospitalName: string;
  latitude: number;
  longitude: number;
  urgency: Urgency;
  status: RequestStatus;
  searchRadiusKm: number;
  matchCount: number;
  createdAt: string;
  expiresAt: string;
}

export interface BloodRequestResponse {
  request: BloodRequestDto;
}

export interface MatchDto {
  id: string;
  rank: number;
  status: MatchStatus;
  notifiedAt: string | null;
  distanceKm: number;
  roadDistanceKm: number | null;
  roadDurationMin: number | null;
  distanceSource: DistanceSource;
  donor: {
    id: string;
    name: string;
    bloodType: BloodType;
    latitude: number;
    longitude: number;
  };
}

export interface MatchesResponse {
  requestId: string;
  searchRadiusKm: number;
  matches: MatchDto[];
}

export interface DonorMatchRequestDto {
  id: string;
  patientBloodType: BloodType;
  unitsNeeded: number;
  hospitalName: string;
  latitude: number;
  longitude: number;
  urgency: Urgency;
  status: RequestStatus;
  createdAt: string;
  expiresAt: string;
}

export interface DonorMatchDto {
  id: string;
  status: MatchStatus;
  rank: number;
  distanceKm: number;
  roadDistanceKm: number | null;
  notifiedAt: string | null;
  request: DonorMatchRequestDto;
}

export interface DonorMatchesResponse {
  matches: DonorMatchDto[];
}

export interface HealthResponse {
  status: "ok";
  time: string;
}

export const API_ERROR_CODES = [
  "VALIDATION_ERROR",
  "UNAUTHORIZED",
  "INVALID_CREDENTIALS",
  "FORBIDDEN",
  "NOT_FOUND",
  "EMAIL_TAKEN",
  "INTERNAL_ERROR",
] as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export interface ApiErrorDetail {
  path: string;
  message: string;
}

export interface ApiError {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: ApiErrorDetail[];
  };
}
