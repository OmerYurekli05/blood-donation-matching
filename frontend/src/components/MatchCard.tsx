import type { MatchDto } from "@bdm/shared";
import { useTranslation } from "react-i18next";
import { formatKm, formatNumber } from "@/i18n/format";
import { formatNotificationTime } from "@/pages/requestDetailUtils";
import MatchStatusBadge from "./MatchStatusBadge";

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
  const { t } = useTranslation();

  const showPhone =
    (match.status === "accepted" || match.status === "donated") && Boolean(match.donor.phone);

  return (
    <div className="ui-panel p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
            {formatNumber(match.rank)}
          </span>
          <span className="font-semibold">{match.donor.name}</span>
          <MatchStatusBadge status={match.status} />
        </div>

        <span className="rounded-md border border-border bg-background px-2 py-0.5 text-xs font-medium text-muted-foreground">
          {t(`enums.distanceSource.${match.distanceSource}`)}
        </span>
      </div>

      {match.notifiedAt && (
        <p className="mb-3 text-xs text-muted-foreground">
          {t("matchCard.notificationTime", {
            time: formatNotificationTime(match.notifiedAt),
          })}
        </p>
      )}

      <div className="grid gap-2 rounded-xl bg-muted/50 p-3 text-sm text-muted-foreground sm:grid-cols-2">
        <div>
          <span className="font-medium text-foreground">{t("matchCard.bloodType")} </span>
          {t(`enums.bloodType.${match.donor.bloodType}`)}
        </div>

        <div>
          <span className="font-medium text-foreground">{t("matchCard.straightDistance")} </span>
          {formatKm(match.distanceKm)}
        </div>

        {match.roadDistanceKm !== null && (
          <div>
            <span className="font-medium text-foreground">{t("matchCard.roadDistance")} </span>
            {formatKm(match.roadDistanceKm)}
          </div>
        )}

        {match.roadDurationMin !== null && (
          <div>
            <span className="font-medium text-foreground">{t("matchCard.duration")} </span>
            {t("matchCard.minutes", {
              count: formatNumber(match.roadDurationMin),
            })}
          </div>
        )}
      </div>

      {(showPhone || match.status === "accepted") && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          {showPhone && match.donor.phone ? (
            <div className="text-sm">
              <span className="font-medium text-foreground">{t("matchCard.phone")} </span>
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
              className="ui-secondary"
            >
              {isMarkingDonated ? t("matchCard.saving") : t("matchCard.markDonated")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
