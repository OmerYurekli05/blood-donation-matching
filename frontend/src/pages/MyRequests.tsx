import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import { ClipboardList } from "lucide-react";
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
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <p role="status" className="ui-state">
          {t("myRequests.loading")}
        </p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="text-2xl font-bold">{t("myRequests.title")}</h1>
        <p role="alert" className="ui-error">
          {resolveTranslatableError(getApiErrorInfo(error), t)}
        </p>
        <button type="button" onClick={() => void refetch()} className="ui-secondary">
          {t("common.retry")}
        </button>
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className="mx-auto max-w-4xl space-y-5 px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("myRequests.title")}</h1>
        <section className="ui-panel flex flex-col items-center gap-4 px-5 py-10 text-center sm:py-14">
          <span className="grid size-16 place-items-center rounded-full bg-accent text-primary">
            <ClipboardList className="size-7" aria-hidden="true" />
          </span>
          <div className="max-w-sm space-y-2">
            <h2 className="text-lg font-semibold">{t("myRequests.empty")}</h2>
            <p className="text-sm text-muted-foreground">{t("myRequests.emptyDescription")}</p>
          </div>
          <Link to="/requests/new" className="ui-primary">
            {t("createRequest.submit")}
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("myRequests.title")}</h1>

        <Link to="/requests/new" className="ui-primary">
          + {t("createRequest.submit")}
        </Link>
      </div>

      <div className="space-y-4">
        {updateStatusMutation.isError && (
          <p role="alert" className="ui-error">
            {resolveTranslatableError(getApiErrorInfo(updateStatusMutation.error), t)}
          </p>
        )}
        {[...requests]
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .map((request) => (
            <div key={request.id} className="space-y-4 ui-panel p-5">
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

              <div className="grid gap-3 rounded-xl bg-muted/50 p-4 text-sm sm:grid-cols-2">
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
                className="inline-flex min-h-[44px] items-center text-sm font-semibold text-primary hover:underline underline-offset-4"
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
                    className="min-h-[44px] rounded-lg bg-green-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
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
                    className="min-h-[44px] rounded-lg bg-red-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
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
