import bcrypt from "bcryptjs";
import type { AuthResponse, LoginInput, MeResponse, RegisterInput, UserDto } from "@bdm/shared";
import { prisma } from "../lib/prisma.ts";
import { Prisma } from "../generated/prisma/client.ts";
import type { Donor, User } from "../generated/prisma/client.ts";
import { HttpError } from "../utils/http-error.ts";
import { signToken } from "../utils/jwt.ts";

import { matchDonorToOpenRequests } from "./rematch.ts";

const BCRYPT_ROUNDS = 10;

export const hashPassword = (password: string) => bcrypt.hash(password, BCRYPT_ROUNDS);

// "YYYY-MM-DD" ⇄ Date. @db.Date sütunları UTC gece yarısı olarak okunur.
const toDate = (value: string | undefined) => (value ? new Date(value) : null);
const toDateString = (value: Date | null) => (value ? value.toISOString().slice(0, 10) : null);

// Yanıtta şifre özeti asla yer almaz; alanlar tek tek seçilir.
export function toUserDto(user: User & { donor: Donor | null }): UserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    donor: user.donor
      ? {
          bloodType: user.donor.bloodType,
          latitude: user.donor.latitude,
          longitude: user.donor.longitude,
          isAvailable: user.donor.isAvailable,
          gender: user.donor.gender,
          birthDate: toDateString(user.donor.birthDate),
          lastDonationDate: toDateString(user.donor.lastDonationDate),
        }
      : null,
  };
}

export async function register(input: RegisterInput): Promise<AuthResponse> {
  const passwordHash = await hashPassword(input.password);

  try {
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone || null,
        passwordHash,
        role: input.role,
        donor:
          input.role === "donor"
            ? {
                create: {
                  bloodType: input.donor.bloodType,
                  latitude: input.donor.latitude,
                  longitude: input.donor.longitude,
                  gender: input.donor.gender ?? null,
                  birthDate: toDate(input.donor.birthDate),
                  lastDonationDate: toDate(input.donor.lastDonationDate),
                },
              }
            : undefined,
      },
      include: { donor: true },
    });
    if (user.donor) {
      await matchDonorToOpenRequests(user.id);
    }
    return { token: signToken(user), user: toUserDto(user) };
  } catch (err) {
    // Önce sorgulayıp sonra yazmak yerine benzersizlik hatası yakalanır; aynı anda gelen iki kayıtta da doğru çalışır.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new HttpError(409, "EMAIL_TAKEN", "Bu e-posta adresiyle kayıtlı bir kullanıcı var.");
    }
    throw err;
  }
}

// Kullanıcı yoksa da bcrypt karşılaştırması yapılır; böylece yanıt süresinden e-postanın kayıtlı
// olup olmadığı anlaşılmaz. Bu özet hiçbir şifreyle eşleşmez.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("kullanici-yok", BCRYPT_ROUNDS);

const invalidCredentials = () =>
  new HttpError(401, "INVALID_CREDENTIALS", "E-posta veya şifre hatalı.");

// E-posta loginSchema'da küçük harfe çevrilmiş gelir. Hangisinin yanlış olduğu söylenmez.
export async function login(input: LoginInput): Promise<AuthResponse> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    include: { donor: true },
  });
  const passwordOk = await bcrypt.compare(
    input.password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );
  if (!user || !passwordOk) {
    throw invalidCredentials();
  }
  return { token: signToken(user), user: toUserDto(user) };
}

// Token geçerli ama kullanıcı silinmişse 401 (frontend oturumu kapatır).
export async function getMe(userId: string): Promise<MeResponse> {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { donor: true } });
  if (!user) {
    throw new HttpError(401, "UNAUTHORIZED", "Oturum açmanız gerekiyor.");
  }
  return { user: toUserDto(user) };
}
