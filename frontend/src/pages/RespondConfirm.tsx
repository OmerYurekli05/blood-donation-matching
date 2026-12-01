import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import type { MatchResponseAnswer, RespondMatchByTokenResponse } from "@bdm/shared";
import { useTranslation } from "react-i18next";
import { apiClient } from "@/api/client";
import { getApiErrorMessage } from "@/api/errors";

function parseAnswer(raw: string | null): MatchResponseAnswer | null {
  if (raw === "accept" || raw === "decline") {
    return raw;
  }
  return null;
}

export default function RespondConfirm() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const token = searchParams.get("token")?.trim() || null;
  const answer = parseAnswer(searchParams.get("answer"));
  const hospital = searchParams.get("hospital")?.trim() || null;

  if (!token || !answer) {
    return <Navigate to="/respond?result=invalid" replace />;
  }

  const isAccept = answer === "accept";

  async function handleConfirm() {
    if (!token || !answer || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const { data } = await apiClient.post<RespondMatchByTokenResponse>("/matches/respond", {
        token,
        answer,
      });

      const params = new URLSearchParams({ result: data.result });
      if (data.result === "accepted" && data.hospitalName) {
        params.set("hospital", data.hospitalName);
      }

      navigate(`/respond?${params.toString()}`, { replace: true });
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err));
      setIsSubmitting(false);
    }
  }

  const badgeClass = isAccept ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700";
  const borderClass = isAccept ? "border-emerald-200" : "border-slate-200";
  const confirmButtonClass = isAccept
    ? "bg-emerald-600 text-white hover:bg-emerald-700"
    : "bg-slate-700 text-white hover:bg-slate-800";

  const title = hospital
    ? t(`respondConfirm.${answer}.titleWithHospital`, { hospital })
    : t(`respondConfirm.${answer}.titleGeneric`);

  return (
    <main className="mx-auto max-w-xl px-4 py-12">
      <div className={`rounded-xl border ${borderClass} bg-white p-6 shadow-sm sm:p-8`}>
        <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${badgeClass}`}>
          {t(`respondConfirm.${answer}.badge`)}
        </span>

        <h1 className="mt-4 text-2xl font-bold text-slate-900">{title}</h1>
        <p className="mt-2 text-base leading-relaxed text-slate-600">
          {t(`respondConfirm.${answer}.description`)}
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleConfirm}
            className={`inline-flex cursor-pointer items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${confirmButtonClass}`}
          >
            {isSubmitting ? t("respondConfirm.submitting") : t(`respondConfirm.${answer}.confirm`)}
          </button>
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {t("respondConfirm.cancel")}
          </Link>
        </div>
      </div>
    </main>
  );
}
