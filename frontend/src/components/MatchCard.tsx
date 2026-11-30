import { BLOOD_TYPE_LABELS, DISTANCE_SOURCE_LABELS, type MatchDto } from "@bdm/shared";
import MatchStatusBadge from "./MatchStatusBadge";
import { formatNotificationTime } from "@/pages/requestDetailUtils";

export interface MatchCardProps {
  match: MatchDto;
  onMarkDonated?: (match: MatchDto) => void;
  isMarkingDonated?: boolean;
}

export default function MatchCard({
  match,
  onMarkDonated,
  isMarkingDonated = false,
}: MatchCardProps) {
  const showPhone =
    (match.status === "accepted" || match.status === "donated") && Boolean(match.donor.phone);

  return (
    <div className="rounded-xl border border-border bg-muted/30 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
            {match.rank}
          </span>
          <span className="font-semibold">{match.donor.name}</span>
          <MatchStatusBadge status={match.status} />
        </div>

        <span className="rounded-md border border-border bg-background px-2 py-0.5 text-xs font-medium text-muted-foreground">
          {DISTANCE_SOURCE_LABELS[match.distanceSource]}
        </span>
      </div>

      {match.notifiedAt && (
        <p className="mb-3 text-xs text-muted-foreground">
          {formatNotificationTime(match.notifiedAt)}&apos;de e-posta gönderildi
        </p>
      )}

      <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
        <div>
          <span className="font-medium text-foreground">Kan Grubu: </span>
          {BLOOD_TYPE_LABELS[match.donor.bloodType]}
        </div>

        <div>
          <span className="font-medium text-foreground">Kuş Uçuşu Mesafe: </span>
          {match.distanceKm.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} km
        </div>

        {match.roadDistanceKm !== null && (
          <div>
            <span className="font-medium text-foreground">Yol Mesafesi: </span>
            {match.roadDistanceKm.toLocaleString("tr-TR", {
              maximumFractionDigits: 1,
            })}{" "}
            km
          </div>
        )}

        {match.roadDurationMin !== null && (
          <div>
            <span className="font-medium text-foreground">Tahmini Süre: </span>
            {match.roadDurationMin} dakika
          </div>
        )}
      </div>

      {(showPhone || match.status === "accepted") && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          {showPhone && match.donor.phone ? (
            <div className="text-sm">
              <span className="font-medium text-foreground">Telefon: </span>
              <a
                href={`tel:${match.donor.phone}`}
                className="font-semibold text-emerald-700 underline hover:text-emerald-800"
              >
                {match.donor.phone}
              </a>
            </div>
          ) : (
            <span />
          )}

          {match.status === "accepted" && onMarkDonated && (
            <button
              type="button"
              disabled={isMarkingDonated}
              onClick={() => onMarkDonated(match)}
              className="min-h-[40px] rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:opacity-50"
            >
              {isMarkingDonated ? "Kaydediliyor..." : "Bağış yaptı"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
