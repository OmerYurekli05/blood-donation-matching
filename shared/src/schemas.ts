import { z } from "zod";
import {
  bloodTypeSchema,
  genderSchema,
  requestStatusSchema,
  roleSchema,
  urgencySchema,
} from "./enums.ts";

// İstek gövdeleri. Frontend formları ve backend doğrulaması aynı şemayı kullanır.
// Kaynak: docs/API.md.

export const latitudeSchema = z
  .number({ error: "Enlem bir sayı olmalı." })
  .min(-90, { error: "Enlem -90 ile 90 arasında olmalı." })
  .max(90, { error: "Enlem -90 ile 90 arasında olmalı." });

export const longitudeSchema = z
  .number({ error: "Boylam bir sayı olmalı." })
  .min(-180, { error: "Boylam -180 ile 180 arasında olmalı." })
  .max(180, { error: "Boylam -180 ile 180 arasında olmalı." });

const dateSchema = z.iso.date({ error: "Tarih YYYY-AA-GG biçiminde olmalı." });

const emailSchema = z
  .string({ error: "E-posta gerekli." })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Geçerli bir e-posta adresi girin." }));

const passwordSchema = z
  .string({ error: "Şifre gerekli." })
  .min(8, { error: "Şifre en az 8 karakter olmalı." })
  .max(72, { error: "Şifre en fazla 72 karakter olabilir." });

const nameSchema = z
  .string({ error: "Ad gerekli." })
  .trim()
  .min(2, { error: "Ad en az 2 karakter olmalı." })
  .max(100, { error: "Ad en fazla 100 karakter olabilir." });

const PHONE_ERROR_MESSAGE = "Telefon numarası 05XX XXX XX XX biçiminde olmalı.";
const TURKISH_MOBILE_REGEX = /^(?:\+?90|0)?(5\d{9})$/;

export const phoneSchema = z
  .string({ error: PHONE_ERROR_MESSAGE })
  .transform((value) => value.replace(/[\s\-().]/g, ""))
  .refine((cleaned) => TURKISH_MOBILE_REGEX.test(cleaned), {
    error: PHONE_ERROR_MESSAGE,
  })
  .transform((cleaned) => {
    const match = cleaned.match(TURKISH_MOBILE_REGEX)!;
    return `+90${match[1]}`;
  });

const userFields = {
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
};

export const donorProfileSchema = z.strictObject({
  bloodType: bloodTypeSchema,
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  gender: genderSchema.optional(),
  birthDate: dateSchema.optional(),
  lastDonationDate: dateSchema.optional(),
});
export type DonorProfileInput = z.infer<typeof donorProfileSchema>;

// role = "donor" ise phone ve donor nesnesi zorunlu, "requester" ise phone isteğe bağlı ve donor gönderilmez (B18).
export const registerSchema = z.discriminatedUnion(
  "role",
  [
    z.strictObject({
      ...userFields,
      phone: phoneSchema,
      role: z.literal("donor"),
      donor: donorProfileSchema,
    }),
    z.strictObject({
      ...userFields,
      phone: phoneSchema.optional(),
      role: z.literal("requester"),
    }),
  ],
  { error: "Rol 'donor' ya da 'requester' olmalı." },
);
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.strictObject({
  email: emailSchema,
  password: z.string({ error: "Şifre gerekli." }).min(1, { error: "Şifre gerekli." }),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const createRequestSchema = z.strictObject({
  patientBloodType: bloodTypeSchema,
  unitsNeeded: z
    .number({ error: "Ünite sayısı gerekli." })
    .int({ error: "Ünite sayısı tam sayı olmalı." })
    .min(1, { error: "En az 1 ünite olmalı." })
    .max(10, { error: "En fazla 10 ünite olabilir." }),
  hospitalName: z
    .string({ error: "Hastane adı gerekli." })
    .trim()
    .min(2, { error: "Hastane adı en az 2 karakter olmalı." })
    .max(150, { error: "Hastane adı en fazla 150 karakter olabilir." }),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  urgency: urgencySchema,
});
export type CreateRequestInput = z.infer<typeof createRequestSchema>;

export const updateRequestStatusSchema = z.strictObject({
  status: z.enum(["fulfilled", "cancelled"], {
    error: "Talep durumu 'fulfilled' ya da 'cancelled' olmalı.",
  }),
});
export type UpdateRequestStatusInput = z.infer<typeof updateRequestStatusSchema>;

export const updateMatchStatusSchema = z.strictObject({
  status: z.literal("donated", {
    error: "Eşleşme durumu 'donated' olmalı.",
  }),
});
export type UpdateMatchStatusInput = z.infer<typeof updateMatchStatusSchema>;

export const updateDonorProfileSchema = z
  .strictObject({
    name: nameSchema.optional(),
    phone: phoneSchema.optional(),
    bloodType: bloodTypeSchema.optional(),
    latitude: latitudeSchema.optional(),
    longitude: longitudeSchema.optional(),
    gender: genderSchema.nullable().optional(),
    birthDate: dateSchema.nullable().optional(),
    lastDonationDate: dateSchema.nullable().optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    error: "En az bir alan gönderilmelidir.",
  });
export type UpdateDonorProfileInput = z.infer<typeof updateDonorProfileSchema>;

export const updateAvailabilitySchema = z.strictObject({
  isAvailable: z.boolean({ error: "Müsaitlik durumu true ya da false olmalı." }),
});
export type UpdateAvailabilityInput = z.infer<typeof updateAvailabilitySchema>;

export const MATCH_RESPONSE_ANSWERS = ["accept", "decline"] as const;
export const matchResponseAnswerSchema = z.enum(MATCH_RESPONSE_ANSWERS, {
  error: "Yanıt 'accept' ya da 'decline' olmalı.",
});
export type MatchResponseAnswer = z.infer<typeof matchResponseAnswerSchema>;

export const respondMatchSchema = z.strictObject({
  answer: matchResponseAnswerSchema,
});
export type RespondMatchInput = z.infer<typeof respondMatchSchema>;

export const respondMatchQuerySchema = z.strictObject({
  token: z.string({ error: "Token gerekli." }).min(1, { error: "Token gerekli." }),
  answer: matchResponseAnswerSchema,
});
export type RespondMatchQuery = z.infer<typeof respondMatchQuerySchema>;

export const respondMatchByTokenSchema = respondMatchQuerySchema;
export type RespondMatchByTokenInput = z.infer<typeof respondMatchByTokenSchema>;

// --- Admin paneli (B13): liste sorgu parametreleri ---
// Sorgu metni (?page=2) sayıya çevrilir. Verilmeyen değerler varsayılana düşer.

export const ADMIN_PAGE_SIZE_DEFAULT = 20;
export const ADMIN_PAGE_SIZE_MAX = 50;

const paginationFields = {
  page: z.coerce
    .number({ error: "Sayfa bir sayı olmalı." })
    .int({ error: "Sayfa tam sayı olmalı." })
    .min(1, { error: "Sayfa en az 1 olmalı." })
    .default(1),
  limit: z.coerce
    .number({ error: "Sayfa boyutu bir sayı olmalı." })
    .int({ error: "Sayfa boyutu tam sayı olmalı." })
    .min(1, { error: "Sayfa boyutu en az 1 olmalı." })
    .max(ADMIN_PAGE_SIZE_MAX, {
      error: `Sayfa boyutu en fazla ${ADMIN_PAGE_SIZE_MAX} olabilir.`,
    })
    .default(ADMIN_PAGE_SIZE_DEFAULT),
};

export const adminUsersQuerySchema = z.strictObject({
  ...paginationFields,
  role: roleSchema.optional(),
});
export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>;

export const adminRequestsQuerySchema = z.strictObject({
  ...paginationFields,
  status: requestStatusSchema.optional(),
});
export type AdminRequestsQuery = z.infer<typeof adminRequestsQuerySchema>;
