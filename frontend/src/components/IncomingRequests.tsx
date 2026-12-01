import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type {
  DonorMatchesResponse,
  MatchResponseAnswer,
  RespondMatchResponse,
  Urgency,
} from "@bdm/shared";
import { apiClient } from "@/api/client";
import { getApiErrorMessage } from "@/api/errors";
import { formatKm } from "@/i18n/format";
import MatchStatusBadge from "./MatchStatusBadge";
import { buildDirectionsUrl, getRemainingTimeInfo } from "./incomingRequestsUtils";

const URGENCY_BADGE_STYLE: Record<Urgency, string> = {
  critical: "border-red-200 bg-red-100 text-red-800",
  high: "border-orange-200 bg-orange-100 text-orange-800",
  normal: "border-blue-200 bg-blue-100 text-blue-800",
};

interface RespondVariables {
  matchId: string;
  answer: MatchResponseAnswer;
}

export default function IncomingRequests() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [matchErrors, setMatchErrors] = useState<Record<string, string>>({});

  const { data, isPending, isError, error, refetch } = useQuery<DonorMatchesResponse>({
    queryKey: ["donor-matches"],
    queryFn: async () => {
      const response = await apiClient.get<DonorMatchesResponse>("/donors/me/matches");
      return response.data;
    },
  });

  const respondMutation = useMutation({
    mutationFn: async ({ matchId, answer }: RespondVariables) => {
      const response = await apiClient.post<RespondMatchResponse>(
        `/matches/${encodeURIComponent(matchId)}/respond`,
        { answer },
      );
      return response.data;
    },
    onSuccess: async (_data, variables) => {
      setMatchErrors((prev) => {
        if (!(variables.matchId in prev)) return prev;
        const next = { ...prev };
        delete next[variables.matchId];
        return next;
      });
      await queryClient.invalidateQueries({ queryKey: ["donor-matches"] });
    },
    onError: (err, variables) => {
      setMatchErrors((prev) => ({
        ...prev,
        [variables.matchId]: getApiErrorMessage(err),
      }));
      void queryClient.invalidateQueries({ queryKey: ["donor-matches"] });
    },
  });

  function formatRemainingLabel(expiresAt: string): string {
    const info = getRemainingTimeInfo(expiresAt);
    if (info.kind === "expired") {
      return t("incomingRequests.expired");
    }
    if (info.kind === "lessThanHour") {
      return t("incomingRequests.lessThanHour");
    }
    return t("incomingRequests.hoursLeft", { count: info.hours });
  }

  return (
    <section id="incoming" aria-label={t("incomingRequests.title")} className="space-y-4">
      <h2 className="text-xl font-semibold">{t("incomingRequests.title")}</h2>

      {isPending ? (
        <p role="status" className="text-sm text-muted-foreground">
          {t("incomingRequests.loading")}
        </p>
      ) : isError ? (
        <div className="space-y-3 rounded-lg border border-red-200 bg-red-50/50 p-4">
          <p role="alert" className="text-sm text-destructive">
            {getApiErrorMessage(error)}
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="min-h-[40px] rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            {t("incomingRequests.retry")}
          </button>
        </div>
      ) : !data.matches.length ? (
        <div className="rounded-lg border border-border bg-muted/30 p-5 text-sm text-muted-foreground">
          {t("incomingRequests.empty")}
        </div>
      ) : (
        <div className="space-y-4">
          {data.matches.map((match) => {
            const distanceKm = match.roadDistanceKm ?? match.distanceKm;
            const isThisPending =
              respondMutation.isPending && respondMutation.variables?.matchId === match.id;
            const errorMessage = matchErrors[match.id];

            return (
              <article
                key={match.id}
                className="rounded-xl border border-border bg-card p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <h3 className="text-lg font-semibold text-foreground">
                      {match.request.hospitalName}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${URGENCY_BADGE_STYLE[match.request.urgency]}`}
                      >
                        {t(`enums.urgency.${match.request.urgency}`)}
                      </span>
                      <MatchStatusBadge status={match.status} />
                    </div>
                  </div>

                  <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                    {formatRemainingLabel(match.request.expiresAt)}
                  </span>
                </div>

                <div className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-3">
                  <div>
                    <span className="font-medium text-foreground">
                      {t("incomingRequests.bloodType")}{" "}
                    </span>
                    {t(`enums.bloodType.${match.request.patientBloodType}`)}
                  </div>
                  <div>
                    <span className="font-medium text-foreground">
                      {t("incomingRequests.unitsNeeded")}{" "}
                    </span>
                    {t("incomingRequests.units", { count: match.request.unitsNeeded })}
                  </div>
                  <div>
                    <span className="font-medium text-foreground">
                      {t("incomingRequests.distance")}{" "}
                    </span>
                    {formatKm(distanceKm)}
                  </div>
                </div>

                {errorMessage && (
                  <p role="alert" className="mt-3 text-sm text-destructive">
                    {errorMessage}
                  </p>
                )}

                {match.status === "notified" && (
                  <div className="mt-4 flex flex-wrap gap-3 border-t border-border pt-4">
                    <button
                      type="button"
                      disabled={isThisPending}
                      onClick={() =>
                        respondMutation.mutate({ matchId: match.id, answer: "accept" })
                      }
                      className="min-h-[44px] rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {t("incomingRequests.accept")}
                    </button>
                    <button
                      type="button"
                      disabled={isThisPending}
                      onClick={() =>
                        respondMutation.mutate({ matchId: match.id, answer: "decline" })
                      }
                      className="min-h-[44px] rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
                    >
                      {t("incomingRequests.decline")}
                    </button>
                  </div>
                )}

                {match.status === "accepted" && (
                  <div className="mt-4 border-t border-border pt-4">
                    <a
                      href={buildDirectionsUrl(match.request.latitude, match.request.longitude)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                      {t("incomingRequests.directions")}
                    </a>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
