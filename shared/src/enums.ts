import { z } from "zod";

// Sabit değerler ve ekran etiketleri. Kaynak: docs/API.md, "Sabit değerler (enum)".

export const BLOOD_TYPES = [
  "A_POS",
  "A_NEG",
  "B_POS",
  "B_NEG",
  "AB_POS",
  "AB_NEG",
  "O_POS",
  "O_NEG",
] as const;
export const bloodTypeSchema = z.enum(BLOOD_TYPES, { error: "Geçerli bir kan grubu seçin." });
export type BloodType = z.infer<typeof bloodTypeSchema>;
export const BLOOD_TYPE_LABELS: Record<BloodType, string> = {
  A_POS: "A Rh+",
  A_NEG: "A Rh−",
  B_POS: "B Rh+",
  B_NEG: "B Rh−",
  AB_POS: "AB Rh+",
  AB_NEG: "AB Rh−",
  O_POS: "0 Rh+",
  O_NEG: "0 Rh−",
};

export const ROLES = ["donor", "requester", "admin"] as const;
export const roleSchema = z.enum(ROLES);
export type Role = z.infer<typeof roleSchema>;
export const ROLE_LABELS: Record<Role, string> = {
  donor: "Bağışçı",
  requester: "Talep eden",
  admin: "Yönetici",
};

export const URGENCIES = ["critical", "high", "normal"] as const;
export const urgencySchema = z.enum(URGENCIES, { error: "Geçerli bir aciliyet seçin." });
export type Urgency = z.infer<typeof urgencySchema>;
export const URGENCY_LABELS: Record<Urgency, string> = {
  critical: "Kritik",
  high: "Yüksek",
  normal: "Normal",
};

export const REQUEST_STATUSES = ["open", "fulfilled", "cancelled", "expired"] as const;
export const requestStatusSchema = z.enum(REQUEST_STATUSES);
export type RequestStatus = z.infer<typeof requestStatusSchema>;
export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  open: "Açık",
  fulfilled: "Karşılandı",
  cancelled: "İptal edildi",
  expired: "Süresi doldu",
};

export const MATCH_STATUSES = [
  "pending",
  "notified",
  "accepted",
  "declined",
  "expired",
  "donated",
] as const;
export const matchStatusSchema = z.enum(MATCH_STATUSES);
export type MatchStatus = z.infer<typeof matchStatusSchema>;
export const MATCH_STATUS_LABELS: Record<MatchStatus, string> = {
  pending: "Bildirim bekliyor",
  notified: "Bildirildi",
  accepted: "Kabul etti",
  declined: "Reddetti",
  expired: "Süresi doldu",
  donated: "Bağış yaptı",
};

export const DISTANCE_SOURCES = ["osrm", "haversine"] as const;
export const distanceSourceSchema = z.enum(DISTANCE_SOURCES);
export type DistanceSource = z.infer<typeof distanceSourceSchema>;
export const DISTANCE_SOURCE_LABELS: Record<DistanceSource, string> = {
  osrm: "Yol mesafesi",
  haversine: "Kuş uçuşu",
};

export const GENDERS = ["male", "female"] as const;
export const genderSchema = z.enum(GENDERS, { error: "Geçerli bir cinsiyet seçin." });
export type Gender = z.infer<typeof genderSchema>;
export const GENDER_LABELS: Record<Gender, string> = {
  male: "Erkek",
  female: "Kadın",
};
