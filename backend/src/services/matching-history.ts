import { prisma } from "../lib/prisma.ts";

export async function getDonorResponseRates(donorIds: string[]): Promise<Map<string, number>> {
  if (donorIds.length === 0) {
    return new Map();
  }
  const history = await prisma.match.groupBy({
    by: ["donorId", "status"],
    where: { donorId: { in: donorIds }, notifiedAt: { not: null } },
    _count: { _all: true },
  });
  const responsesByDonor = new Map<string, { accepted: number; total: number }>();
  for (const group of history) {
    const counts = responsesByDonor.get(group.donorId) ?? { accepted: 0, total: 0 };
    counts.total += group._count._all;
    if (group.status === "accepted" || group.status === "donated") {
      counts.accepted += group._count._all;
    }
    responsesByDonor.set(group.donorId, counts);
  }
  return new Map(
    Array.from(responsesByDonor, ([id, counts]) => [id, counts.accepted / counts.total]),
  );
}
