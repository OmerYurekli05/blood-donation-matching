import { prisma } from "../src/lib/prisma.ts";
import { hashPassword } from "../src/services/auth.ts";
import { DEMO_REQUESTER, SEED_DONORS, SEED_EMAIL_DOMAIN, SEED_PASSWORD } from "./seed-data.ts";

// Seed (M6): 20 bağışçı + 1 demo talep eden. Çalıştırma: npm run db:seed
// Tekrar çalıştırılabilir: önceki seed hesapları (ve onlara bağlı talepler, eşleşmeler) silinip
// baştan yazılır. Kayıt formundan eklenen kullanıcılara dokunulmaz.

const toDate = (value: string | undefined) => (value ? new Date(value) : null);

async function main() {
  const passwordHash = await hashPassword(SEED_PASSWORD);

  await prisma.$transaction(
    async (tx) => {
      await tx.user.deleteMany({ where: { email: { endsWith: `@${SEED_EMAIL_DOMAIN}` } } });

      await tx.user.create({ data: { ...DEMO_REQUESTER, passwordHash, role: "requester" } });

      for (const d of SEED_DONORS) {
        await tx.user.create({
          data: {
            name: d.name,
            email: d.email,
            phone: d.phone,
            passwordHash,
            role: "donor",
            donor: {
              create: {
                bloodType: d.bloodType,
                latitude: d.latitude,
                longitude: d.longitude,
                isAvailable: d.isAvailable,
                gender: d.gender ?? null,
                birthDate: toDate(d.birthDate),
                lastDonationDate: toDate(d.lastDonationDate),
              },
            },
          },
        });
      }
    },
    { timeout: 30_000 },
  );

  console.log(
    `Seed tamam: ${SEED_DONORS.length} bağışçı + 1 demo talep eden (${DEMO_REQUESTER.email}).`,
  );
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
