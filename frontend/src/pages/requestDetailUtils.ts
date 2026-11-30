import type { MatchDto } from "@bdm/shared";

export interface MatchSummary {
  notified: number;
  accepted: number;
  declined: number;
  pending: number;
}

/**
 * Talep detayındaki eşleşme listesi için özet sayaçları hesaplar (F14).
 * Bildirim giden: notified + accepted + declined + donated.
 */
export function summarizeMatches(matches: readonly MatchDto[]): MatchSummary {
  let notified = 0;
  let accepted = 0;
  let declined = 0;
  let pending = 0;

  for (const match of matches) {
    if (
      match.status === "notified" ||
      match.status === "accepted" ||
      match.status === "declined" ||
      match.status === "donated"
    ) {
      notified += 1;
    }
    if (match.status === "accepted") {
      accepted += 1;
    } else if (match.status === "declined") {
      declined += 1;
    } else if (match.status === "pending") {
      pending += 1;
    }
  }

  return { notified, accepted, declined, pending };
}

/**
 * ISO tarih metnini tr-TR saat biçimine (HH:MM) çevirir.
 */
export function formatNotificationTime(isoDate: string): string {
  return new Intl.DateTimeFormat("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(isoDate));
}
