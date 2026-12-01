import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import type { BloodRequestDto } from "@bdm/shared";
import { useTranslation } from "react-i18next";
import { formatDate, formatNumber } from "@/i18n/format";
import { apiClient } from "@/api/client";
import { getApiErrorInfo, resolveTranslatableError } from "@/api/errors";

export default function MyRequests() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "fulfilled" | "cancelled" }) => {
      await apiClient.patch(`/requests/${encodeURIComponent(id)}/status`, { status });
    },
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-requests"] }),
        queryClient.invalidateQueries({
          queryKey: ["request", variables.id],
        }),
      ]);
    },
  });
  const {
    data: requests = [],
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["my-requests"],
    queryFn: async (): Promise<BloodRequestDto[]> => {
      const response = await apiClient.get<{ requests: BloodRequestDto[] }>("/requests");
      return response.data.requests;
    },
  });
  if (isPending) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        <p role="status">{t("myRequests.loading")}</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-6 sm:px-6">
        <h1 className="text-2xl font-bold">{t("myRequests.title")}</h1>
        <p role="alert" className="text-red-600">
          {resolveTranslatableError(getApiErrorInfo(error), t)}
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="min-h-[44px] rounded-lg bg-blue-600 px-4 py-2.5 text-white hover:bg-blue-700"
        >
          {t("common.retry")}
        </button>
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6">
        <h1 className="text-2xl font-bold">{t("myRequests.title")}</h1>
        <p className="text-muted-foreground">{t("myRequests.empty")}</p>
        <Link
          to="/requests/new"
          className="inline-flex min-h-[44px] items-center rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700"
        >
          {t("createRequest.submit")}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("myRequests.title")}</h1>

        <Link
          to="/requests/new"
          className="inline-flex min-h-[44px] items-center rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700"
        >
          + {t("createRequest.submit")}
        </Link>
      </div>

      <div className="space-y-4">
        {updateStatusMutation.isError && (
          <p role="alert" className="text-sm text-red-600">
            {resolveTranslatableError(getApiErrorInfo(updateStatusMutation.error), t)}
          </p>
        )}
        {[...requests]
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .map((request) => (
            <div
              key={request.id}
              className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">{request.hospitalName}</h2>

                <span
                  className={`rounded-full px-3 py-1 text-sm font-medium ${
                    request.status === "open"
                      ? "bg-green-100 text-green-800"
                      : request.status === "fulfilled"
                        ? "bg-blue-100 text-blue-800"
                        : request.status === "cancelled"
                          ? "bg-gray-100 text-gray-700"
                          : "bg-orange-100 text-orange-800"
                  }`}
                >
                  {t(`enums.requestStatus.${request.status}`)}
                </span>
              </div>

              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <p>
                  <strong>{t("matchCard.bloodType")}</strong>{" "}
                  {t(`enums.bloodType.${request.patientBloodType}`)}
                </p>
                <p>
                  <strong>{t("myRequests.units")}</strong> {formatNumber(request.unitsNeeded)}
                </p>
                <p>
                  <strong>{t("resultMap.urgency")}</strong> {t(`enums.urgency.${request.urgency}`)}
                </p>
                <p>
                  <strong>{t("myRequests.matches")}</strong> {formatNumber(request.matchCount)}
                </p>
                <p>
                  <strong>{t("myRequests.created")}</strong> {formatDate(request.createdAt)}
                </p>
              </div>

              <Link
                to={`/requests/${request.id}`}
                className="inline-flex min-h-[44px] items-center text-sm font-semibold text-blue-600 hover:underline"
              >
                {t("myRequests.details")} →
              </Link>
              {request.status === "open" && (
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={updateStatusMutation.isPending}
                    onClick={() => {
                      if (window.confirm(t("myRequests.confirmFulfill"))) {
                        updateStatusMutation.mutate({
                          id: request.id,
                          status: "fulfilled",
                        });
                      }
                    }}
                    className="min-h-[44px] rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {t("myRequests.fulfill")}
                  </button>

                  <button
                    type="button"
                    disabled={updateStatusMutation.isPending}
                    onClick={() => {
                      if (window.confirm(t("myRequests.confirmCancel"))) {
                        updateStatusMutation.mutate({
                          id: request.id,
                          status: "cancelled",
                        });
                      }
                    }}
                    className="min-h-[44px] rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {t("myRequests.cancel")}
                  </button>
                </div>
              )}
            </div>
          ))}
      </div>
    </div>
  );
}
