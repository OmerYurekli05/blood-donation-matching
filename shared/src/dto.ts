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

export interface BloodRequestListResponse {
  requests: BloodRequestDto[];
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
  score: number | null;
  donor: {
    id: string;
    name: string;
    bloodType: BloodType;
    latitude: number;
    longitude: number;
    phone: string | null;
  };
}

export interface MatchesResponse {
  requestId: string;
  searchRadiusKm: number;
  matches: MatchDto[];
}

export interface MatchResponse {
  match: MatchDto;
}

export interface RouteResponse {
  route: {
    coordinates: [latitude: number, longitude: number][];
    distanceKm: number;
    durationMin: number;
  } | null;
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

export const MATCH_RESPONSE_RESULTS = [
  "accepted",
  "declined",
  "already",
  "expired",
  "invalid",
] as const;
export type MatchResponseResult = (typeof MATCH_RESPONSE_RESULTS)[number];

export interface RespondMatchResponse {
  match: {
    id: string;
    status: MatchStatus;
    respondedAt: string;
  };
  request: {
    id: string;
    hospitalName: string;
    patientBloodType: BloodType;
    unitsNeeded: number;
    urgency: Urgency;
    status: RequestStatus;
    expiresAt: string;
  };
}

export interface RespondMatchByTokenResponse {
  result: MatchResponseResult;
  hospitalName?: string;
  match?: RespondMatchResponse["match"];
  request?: RespondMatchResponse["request"];
}

// --- Admin paneli (B13) ---

// Sayfalı liste yanıtı. pages, toplam sayfa sayısıdır (liste boşsa 0).
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}

export interface AdminUserDto {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  createdAt: string;
  // Yalnızca bağışçılarda dolu; talep eden ve admin için null.
  donor: { bloodType: BloodType; isAvailable: boolean } | null;
}

export interface AdminRequestDto extends BloodRequestDto {
  requester: { id: string; name: string; email: string };
}

export interface AdminStatsDto {
  usersByRole: Record<Role, number>;
  donorsByBloodType: Record<BloodType, number>;
  availableDonors: number;
  requestsByStatus: Record<RequestStatus, number>;
  matchesByStatus: Record<MatchStatus, number>;
  // (kabul eden + bağış yapan) / bildirimi gitmiş eşleşmeler; 0 ile 1 arası. Bildirim yoksa null.
  acceptanceRate: number | null;
  // Gönderilen e-posta / (gönderilen + başarısız); 0 ile 1 arası. Hiç gönderim yoksa null.
  emailSuccessRate: number | null;
  // Eşleşmelerin ortalama kuş uçuşu mesafesi (km, 1 basamak). Eşleşme yoksa null.
  averageMatchDistanceKm: number | null;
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
  "INVALID_STATUS",
  "RATE_LIMITED",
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
