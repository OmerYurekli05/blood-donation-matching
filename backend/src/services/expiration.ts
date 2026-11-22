import { prisma } from "../lib/prisma.ts";

export interface ExpirationResult {
  closedRequestsCount: number;
  closedMatchesCount: number;
}

/**
 * Süresi dolan açık talepleri ve bu taleplere ait yanıtsız eşleşmeleri kapatır (B17).
 *
 * Kurallar:
 * - status = "open" ve expiresAt <= now olan taleplerin durumunu "expired" yapar.
 * - Bu taleplere ait henüz yanıtlanmamış (status: "pending" veya "notified") eşleşmelerin durumunu "expired" yapar.
 * - Tek veritabanı işleminde (transaction) atomik olarak çalışır.
 * - Kapatılan talep ve eşleşme sayılarını döner.
 */
export async function closeExpiredRequests(now: Date = new Date()): Promise<ExpirationResult> {
  return await prisma.$transaction(async (tx) => {
    const expiredRequests = await tx.bloodRequest.findMany({
      where: {
        status: "open",
        expiresAt: { lte: now },
      },
      select: { id: true },
    });

    if (expiredRequests.length === 0) {
      return { closedRequestsCount: 0, closedMatchesCount: 0 };
    }

    const requestIds = expiredRequests.map((r) => r.id);

    const requestUpdate = await tx.bloodRequest.updateMany({
      where: { id: { in: requestIds } },
      data: { status: "expired" },
    });

    const matchUpdate = await tx.match.updateMany({
      where: {
        requestId: { in: requestIds },
        status: { in: ["pending", "notified"] },
      },
      data: { status: "expired" },
    });

    return {
      closedRequestsCount: requestUpdate.count,
      closedMatchesCount: matchUpdate.count,
    };
  });
}

/**
 * Süresi dolan talepleri periyodik olarak kapatan zamanlanmış işi başlatır (B17).
 *
 * @param intervalMs Kontrol aralığı (milisaniye cinsinden, varsayılan: 60000 ms / 1 dakika).
 * @returns Zamanlayıcıyı durdurmak için `stop()` fonksiyonu içeren nesne.
 */
export function startExpirationJob(intervalMs: number = 60 * 1000): { stop: () => void } {
  const timer = setInterval(async () => {
    try {
      const result = await closeExpiredRequests();
      if (result.closedRequestsCount > 0) {
        console.log(
          `[B17] ${result.closedRequestsCount} süresi dolan talep kapatıldı (${result.closedMatchesCount} eşleşme expired yapıldı).`,
        );
      }
    } catch (error) {
      console.error("[B17] Süresi dolan talepleri kapatırken hata:", error);
    }
  }, intervalMs);

  if (typeof timer.unref === "function") {
    timer.unref();
  }

  return {
    stop: () => clearInterval(timer),
  };
}
