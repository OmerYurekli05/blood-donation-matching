import { closeExpiredRequests } from "../services/expiration.ts";
import { prisma } from "../lib/prisma.ts";

async function main() {
  console.log("==================================================");
  console.log("   KAN BAĞIŞI SİSTEMİ - B17 SÜRE DOLUMU");
  console.log("   Süresi Dolan Talepleri Kapatma İşi");
  console.log("==================================================\n");

  const start = Date.now();
  try {
    const result = await closeExpiredRequests();
    const duration = Date.now() - start;

    console.log(`İşlem tamamlandı (${duration} ms):`);
    console.log(`- Kapatılan talep sayısı: ${result.closedRequestsCount}`);
    console.log(`- Süresi dolan eşleşme sayısı: ${result.closedMatchesCount}`);
  } catch (error) {
    console.error("Süresi dolan talepler kapatılırken hata oluştu:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

main();
