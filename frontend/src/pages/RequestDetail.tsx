import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "react-router";
import { useTranslation } from "react-i18next";
import { formatCoordinates, formatDate, formatKm, formatNumber } from "@/i18n/format";
import type { BloodRequestResponse, MatchDto, MatchesResponse } from "@bdm/shared";
import { apiClient } from "@/api/client";
import { getApiErrorInfo, resolveTranslatableError } from "@/api/errors";
import { ResultMap } from "@/components";
import MatchCard from "@/components/MatchCard";
import { summarizeMatches } from "./requestDetailUtils";

const AUTO_REFRESH_INTERVAL_MS = 15_000;

export default function RequestDetail() {
  const { t } = useTranslation();

  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  function translateError(error: unknown): string {
    return resolveTranslatableError(getApiErrorInfo(error), t);
  }

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["request", id],
    queryFn: async () => {
      const response = await apiClient.get<BloodRequestResponse>(
        `/requests/${encodeURIComponent(id!)}`,
      );
      return response.data.request;
    },
    enabled: Boolean(id),
    refetchInterval: (query) =>
      query.state.data?.status === "open" ? AUTO_REFRESH_INTERVAL_MS : false,
  });

  const {
    data: matchesData,
    isPending: isMatchesPending,
    isError: isMatchesError,
    error: matchesError,
    refetch: refetchMatches,
  } = useQuery({
    queryKey: ["request-matches", id],
    queryFn: async () => {
      const response = await apiClient.get<MatchesResponse>(
        `/requests/${encodeURIComponent(id!)}/matches`,
      );
      return response.data;
    },
    enabled: Boolean(id),
    refetchInterval: data?.status === "open" ? AUTO_REFRESH_INTERVAL_MS : false,
  });

  const markDonatedMutation = useMutation({
    mutationFn: async (matchId: string) => {
      await apiClient.patch(
        `/requests/${encodeURIComponent(id!)}/matches/${encodeURIComponent(matchId)}`,
        { status: "donated" },
      );
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["request", id] }),
        queryClient.invalidateQueries({ queryKey: ["request-matches", id] }),
      ]);
    },
  });

  function handleMarkDonated(match: MatchDto) {
    const confirmed = window.confirm(
      t("requestDetail.confirmDonation", {
        name: match.donor.name,
      }),
    );

    if (!confirmed) {
      return;
    }

    markDonatedMutation.mutate(match.id);
  }

  if (!id) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        <p role="alert" className="text-red-600">
          {t("requestDetail.missingId")}
        </p>
      </div>
    );
  }

  if (isPending) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        <p role="status">{t("requestDetail.loading")}</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-6 sm:px-6">
        <h1 className="text-2xl font-bold">{t("requestDetail.title")}</h1>
        <p role="alert" className="text-red-600">
          {translateError(error)}
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="min-h-[44px] rounded-lg bg-blue-600 px-4 py-2.5 text-white"
        >
          {t("requestDetail.retry")}
        </button>
      </div>
    );
  }

  const request = data;
  const sortedMatches = matchesData ? [...matchesData.matches].sort((a, b) => a.rank - b.rank) : [];

  const summary = summarizeMatches(sortedMatches);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <div className="space-y-2">
        <Link to="/requests" className="text-sm font-medium text-blue-600 hover:underline">
          {t("requestDetail.back")}
        </Link>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {t("requestDetail.bloodRequestTitle")}
        </h1>

        <p className="break-all text-sm text-muted-foreground">
          {t("requestDetail.requestId", { id: request.id })}
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold sm:text-2xl">{request.hospitalName}</h2>

          <span className="rounded-full bg-muted px-4 py-2 text-sm font-semibold">
            {t(`enums.requestStatus.${request.status}`)}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <DetailItem
            label={t("requestDetail.bloodType")}
            value={t(`enums.bloodType.${request.patientBloodType}`)}
          />

          <DetailItem
            label={t("requestDetail.unitsNeeded")}
            value={t("requestDetail.units", {
              count: request.unitsNeeded,
              units: formatNumber(request.unitsNeeded),
            })}
          />

          <DetailItem
            label={t("requestDetail.urgency")}
            value={t(`enums.urgency.${request.urgency}`)}
          />

          <DetailItem
            label={t("requestDetail.matchCount")}
            value={formatNumber(request.matchCount)}
          />

          <DetailItem
            label={t("requestDetail.searchRadius")}
            value={formatKm(request.searchRadiusKm)}
          />

          <DetailItem
            label={t("requestDetail.status")}
            value={t(`enums.requestStatus.${request.status}`)}
          />

          <DetailItem
            label={t("requestDetail.createdAt")}
            value={formatDate(request.createdAt, { dateStyle: "long", timeStyle: "short" })}
          />

          <DetailItem
            label={t("requestDetail.expiresAt")}
            value={formatDate(request.expiresAt, { dateStyle: "long", timeStyle: "short" })}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 text-lg font-semibold sm:text-xl">
          {t("requestDetail.hospitalLocation")}
        </h2>

        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
          <span>
            {t("locationPicker.latitude")}: {formatCoordinates(request.latitude, 6)}
          </span>
          <span>
            {t("locationPicker.longitude")}: {formatCoordinates(request.longitude, 6)}
          </span>
        </div>

        <a
          href={`https://www.google.com/maps/search/?api=1&query=${request.latitude},${request.longitude}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700"
        >
          {t("requestDetail.openMap")}
        </a>
      </div>

      {/* H2: Sonuç Haritası */}
      <ResultMap
        request={request}
        matches={sortedMatches}
        height="300px"
        className="[&_.map-wrapper]:md:h-[420px]"
      />

      {/* Eşleşen Bağışçılar (H3 + F14) */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold sm:text-xl">{t("requestDetail.matchedDonors")}</h2>

          {request.status === "open" && (
            <span className="text-xs text-muted-foreground">{t("requestDetail.autoRefresh")}</span>
          )}
        </div>

        <p className="mb-4 text-sm text-muted-foreground">
          {t("requestDetail.distanceDescription")}
        </p>

        {isMatchesPending && (
          <p role="status" className="text-sm text-muted-foreground">
            {t("requestDetail.loadingDonors")}
          </p>
        )}

        {isMatchesError && (
          <div className="space-y-3">
            <p role="alert" className="text-sm text-red-600">
              {translateError(matchesError)}
            </p>
            <button
              type="button"
              onClick={() => void refetchMatches()}
              className="min-h-[44px] rounded-lg bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700"
            >
              {t("requestDetail.retry")}
            </button>
          </div>
        )}

        {markDonatedMutation.isError && (
          <p role="alert" className="mb-4 text-sm text-red-600">
            {translateError(markDonatedMutation.error)}
          </p>
        )}

        {!isMatchesPending && !isMatchesError && sortedMatches.length === 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            {t("requestDetail.noDonors")}
          </div>
        )}

        {!isMatchesPending && !isMatchesError && sortedMatches.length > 0 && (
          <>
            <p
              data-testid="match-summary"
              className="mb-4 rounded-xl bg-muted/60 px-4 py-2.5 text-sm font-medium text-foreground"
            >
              {t("requestDetail.summary", {
                notified: formatNumber(summary.notified),
                accepted: formatNumber(summary.accepted),
                declined: formatNumber(summary.declined),
                pending: formatNumber(summary.pending),
              })}
            </p>

            <div className="space-y-4">
              {sortedMatches.map((match) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  onMarkDonated={handleMarkDonated}
                  isMarkingDonated={
                    markDonatedMutation.isPending && markDonatedMutation.variables === match.id
                  }
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/50 p-3.5">
      <p className="mb-1 text-xs text-muted-foreground">{label}</p>
      <p className="text-base font-semibold">{value}</p>
    </div>
  );
}
