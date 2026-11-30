import type { MatchStatus } from "@bdm/shared";
import { useTranslation } from "react-i18next";

const STATUS_STYLE: Record<MatchStatus, string> = {
  pending: "border-slate-200 bg-slate-100 text-slate-700",
  notified: "border-blue-200 bg-blue-100 text-blue-800",
  accepted: "border-emerald-200 bg-emerald-100 text-emerald-800",
  declined: "border-red-200 bg-red-100 text-red-800",
  donated: "border-purple-200 bg-purple-100 text-purple-800",
  expired: "border-orange-200 bg-orange-100 text-orange-800",
};

export interface MatchStatusBadgeProps {
  status: MatchStatus;
}

export default function MatchStatusBadge({ status }: MatchStatusBadgeProps) {
  const { t } = useTranslation();

  return (
    <span
      data-status={status}
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[status]}`}
    >
      {t(`enums.matchStatus.${status}`)}
    </span>
  );
}
