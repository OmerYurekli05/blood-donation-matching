import { Link, useSearchParams } from "react-router";
import type { MatchResponseResult } from "@bdm/shared";
import { useTranslation } from "react-i18next";

interface ResultContent {
  badgeClass: string;
  borderClass: string;
}

const RESULT_CONTENT: Record<MatchResponseResult, ResultContent> = {
  accepted: {
    badgeClass: "bg-emerald-100 text-emerald-800",
    borderClass: "border-emerald-200",
  },
  declined: {
    badgeClass: "bg-slate-100 text-slate-700",
    borderClass: "border-slate-200",
  },
  already: {
    badgeClass: "bg-amber-100 text-amber-800",
    borderClass: "border-amber-200",
  },
  expired: {
    badgeClass: "bg-orange-100 text-orange-800",
    borderClass: "border-orange-200",
  },
  invalid: {
    badgeClass: "bg-red-100 text-red-800",
    borderClass: "border-red-200",
  },
};

function parseResult(raw: string | null): MatchResponseResult {
  if (
    raw === "accepted" ||
    raw === "declined" ||
    raw === "already" ||
    raw === "expired" ||
    raw === "invalid"
  ) {
    return raw;
  }
  return "invalid";
}

export default function RespondResult() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const result = parseResult(searchParams.get("result"));
  const hospital = searchParams.get("hospital")?.trim() || null;
  const content = RESULT_CONTENT[result];

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <div className={`ui-panel border-t-4 ${content.borderClass} p-6 sm:p-8`} role="status">
        <span
          className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${content.badgeClass}`}
        >
          {t(`respondResult.${result}.badge`)}
        </span>

        <h1 className="mt-4 text-2xl font-bold text-foreground">
          {t(`respondResult.${result}.title`)}
        </h1>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">
          {t(`respondResult.${result}.description`)}
        </p>

        {result === "accepted" && (
          <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            {hospital
              ? t("respondResult.hospital", { hospital })
              : t("respondResult.hospitalGeneric")}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/" className="ui-primary">
            {t("respondResult.home")}
          </Link>
          <Link to="/donor" className="ui-secondary">
            {t("respondResult.dashboard")}
          </Link>
        </div>
      </div>
    </div>
  );
}
