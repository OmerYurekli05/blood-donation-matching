import {
  BLOOD_TYPES,
  MATCH_STATUSES,
  REQUEST_STATUSES,
  ROLES,
  type AdminRequestDto,
  type AdminRequestsQuery,
  type AdminStatsDto,
  type AdminUserDto,
  type AdminUsersQuery,
  type PaginatedResponse,
} from "@bdm/shared";
import { prisma } from "../lib/prisma.ts";
import { HttpError } from "../utils/http-error.ts";
import { toBloodRequestDto } from "./requests.ts";

// Admin paneli servisi (B13). Route'lar yalnızca girdiyi doğrular ve buradaki fonksiyonları çağırır.

// ---------------------------------------------------------------------------
// Sayfalama
// ---------------------------------------------------------------------------

interface PageQuery {
  page: number;
  limit: number;
}

// Prisma'nın skip/take değerleri: 2. sayfa, 20'lik sayfada ilk 20 kaydı atlar.
function toSkipTake({ page, limit }: PageQuery) {
  return { skip: (page - 1) * limit, take: limit };
}

function toPaginatedResponse<T>(
  items: T[],
  total: number,
  { page, limit }: PageQuery,
): PaginatedResponse<T> {
  return { items, total, page, pages: Math.ceil(total / limit) };
}

// ---------------------------------------------------------------------------
// Kullanıcılar
// ---------------------------------------------------------------------------

// Şifre özeti hiçbir zaman seçilmez; yanıta girecek alanlar burada tek tek yazılır.
const adminUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  createdAt: true,
  donor: { select: { bloodType: true, isAvailable: true } },
} as const;

export async function listUsers(query: AdminUsersQuery): Promise<PaginatedResponse<AdminUserDto>> {
  const where = query.role ? { role: query.role } : {};

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      select: adminUserSelect,
      // En yeni kayıt en üstte; aynı anda oluşanlar id ile sabit sıralanır.
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      ...toSkipTake(query),
    }),
    prisma.user.count({ where }),
  ]);

  const items: AdminUserDto[] = users.map((user) => ({
    ...user,
    createdAt: user.createdAt.toISOString(),
  }));
  return toPaginatedResponse(items, total, query);
}

// ---------------------------------------------------------------------------
// Talepler
// ---------------------------------------------------------------------------

export async function listRequests(
  query: AdminRequestsQuery,
): Promise<PaginatedResponse<AdminRequestDto>> {
  const where = query.status ? { status: query.status } : {};

  const [requests, total] = await prisma.$transaction([
    prisma.bloodRequest.findMany({
      where,
      include: {
        _count: { select: { matches: true } },
        requester: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      ...toSkipTake(query),
    }),
    prisma.bloodRequest.count({ where }),
  ]);

  const items: AdminRequestDto[] = requests.map((request) => ({
    ...toBloodRequestDto(request),
    requester: request.requester,
  }));
  return toPaginatedResponse(items, total, query);
}

// Sahte ya da kötüye kullanılan talebi siler. Eşleşmeler veritabanında cascade ile silinir;
// gönderilmiş e-postaların kayıtları (notifications) kalır, eşleşme bağlantıları boşalır.
export async function deleteRequest(id: string): Promise<void> {
  // Önce bakıp sonra silmek yerine tek sorgu: aynı anda gelen iki silme isteğinde de doğru çalışır.
  const { count } = await prisma.bloodRequest.deleteMany({ where: { id } });
  if (count === 0) {
    throw new HttpError(404, "NOT_FOUND", "Talep bulunamadı.");
  }
}

// ---------------------------------------------------------------------------
// İstatistikler
// ---------------------------------------------------------------------------

// Veritabanından okunan ham sayılar. Oranlar ve ortalama buildStats içinde hesaplanır;
// böylece hesap kısmı veritabanı olmadan, bilinen sayılarla test edilebilir.
export interface StatCounts {
  usersByRole: Partial<Record<string, number>>;
  donorsByBloodType: Partial<Record<string, number>>;
  availableDonors: number;
  requestsByStatus: Partial<Record<string, number>>;
  matchesByStatus: Partial<Record<string, number>>;
  notifiedMatches: number;
  emailsSent: number;
  emailsFailed: number;
  matchCount: number;
  matchDistanceSumKm: number;
}

// groupBy sonucunu { değer: adet } nesnesine çevirir:
// countBy([{ role: "donor", _count: 3 }], (row) => row.role) → { donor: 3 }
function countBy<Row extends { _count: number }>(
  rows: Row[],
  keyOf: (row: Row) => string,
): Partial<Record<string, number>> {
  return Object.fromEntries(rows.map((row) => [keyOf(row), row._count]));
}

export async function collectStatCounts(): Promise<StatCounts> {
  const [
    usersByRole,
    donorsByBloodType,
    availableDonors,
    requestsByStatus,
    matchesByStatus,
    notifiedMatches,
    emailsByStatus,
    matchDistance,
  ] = await prisma.$transaction([
    prisma.user.groupBy({ by: ["role"], _count: true, orderBy: { role: "asc" } }),
    prisma.donor.groupBy({ by: ["bloodType"], _count: true, orderBy: { bloodType: "asc" } }),
    prisma.donor.count({ where: { isAvailable: true } }),
    prisma.bloodRequest.groupBy({ by: ["status"], _count: true, orderBy: { status: "asc" } }),
    prisma.match.groupBy({ by: ["status"], _count: true, orderBy: { status: "asc" } }),
    prisma.match.count({ where: { notifiedAt: { not: null } } }),
    prisma.notification.groupBy({ by: ["status"], _count: true, orderBy: { status: "asc" } }),
    prisma.match.aggregate({ _count: true, _sum: { distanceKm: true } }),
  ]);

  const emails = countBy(emailsByStatus, (row) => row.status);
  return {
    usersByRole: countBy(usersByRole, (row) => row.role),
    donorsByBloodType: countBy(donorsByBloodType, (row) => row.bloodType),
    availableDonors,
    requestsByStatus: countBy(requestsByStatus, (row) => row.status),
    matchesByStatus: countBy(matchesByStatus, (row) => row.status),
    notifiedMatches,
    emailsSent: emails.sent ?? 0,
    emailsFailed: emails.failed ?? 0,
    matchCount: matchDistance._count,
    matchDistanceSumKm: matchDistance._sum.distanceKm ?? 0,
  };
}

// Bütün enum değerleri yanıtta görünsün diye eksikler 0 ile doldurulur:
// zeroFilled(["A_POS", "O_NEG"], { O_NEG: 2 }) → { A_POS: 0, O_NEG: 2 }
function zeroFilled<K extends string>(
  keys: readonly K[],
  counts: Partial<Record<string, number>>,
): Record<K, number> {
  return Object.fromEntries(keys.map((key) => [key, counts[key] ?? 0])) as Record<K, number>;
}

// Payda 0 ise oran tanımsızdır; 0 yerine null döner ki arayüz "veri yok" gösterebilsin.
function ratio(part: number, whole: number): number | null {
  return whole === 0 ? null : part / whole;
}

const roundToOneDecimal = (value: number) => Math.round(value * 10) / 10;

export function buildStats(counts: StatCounts): AdminStatsDto {
  const matchesByStatus = zeroFilled(MATCH_STATUSES, counts.matchesByStatus);
  const acceptedMatches = matchesByStatus.accepted + matchesByStatus.donated;
  const emailsTotal = counts.emailsSent + counts.emailsFailed;
  const averageDistance = ratio(counts.matchDistanceSumKm, counts.matchCount);

  return {
    usersByRole: zeroFilled(ROLES, counts.usersByRole),
    donorsByBloodType: zeroFilled(BLOOD_TYPES, counts.donorsByBloodType),
    availableDonors: counts.availableDonors,
    requestsByStatus: zeroFilled(REQUEST_STATUSES, counts.requestsByStatus),
    matchesByStatus,
    acceptanceRate: ratio(acceptedMatches, counts.notifiedMatches),
    emailSuccessRate: ratio(counts.emailsSent, emailsTotal),
    averageMatchDistanceKm: averageDistance === null ? null : roundToOneDecimal(averageDistance),
  };
}

export async function getStats(): Promise<AdminStatsDto> {
  return buildStats(await collectStatCounts());
}
