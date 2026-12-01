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
    <main className="mx-auto max-w-xl px-4 py-12">
      <div
        className={`rounded-xl border ${content.borderClass} bg-white p-6 shadow-sm sm:p-8`}
        role="status"
      >
        <span
          className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${content.badgeClass}`}
        >
          {t(`respondResult.${result}.badge`)}
        </span>

        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          {t(`respondResult.${result}.title`)}
        </h1>
        <p className="mt-2 text-base leading-relaxed text-slate-600">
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
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            {t("respondResult.home")}
          </Link>
          <Link
            to="/donor"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {t("respondResult.dashboard")}
          </Link>
        </div>
      </div>
    </main>
  );
}
