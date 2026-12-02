import { useState } from "react";
import { useTranslation } from "react-i18next";
import { REQUEST_STATUSES, type AdminRequestDto, type RequestStatus } from "@bdm/shared";
import { useAdminRequests, useDeleteRequest } from "@/api/admin";
import { getApiErrorInfo, resolveTranslatableError } from "@/api/errors";
import { formatNumber } from "@/i18n/format";
import Pagination from "@/components/admin/Pagination";
import QueryState from "@/components/admin/QueryState";
import { formatDate } from "@/components/admin/format";

// "Talepler" sekmesi: durum süzgeçli, sayfalı talep tablosu ve sahte talebi silme.
export default function AdminRequests() {
  const { t } = useTranslation();
  const [status, setStatus] = useState<RequestStatus | undefined>(undefined);
  const [page, setPage] = useState(1);
  const { data, isPending, error, refetch } = useAdminRequests({ status, page });
  const deleteRequest = useDeleteRequest();

  function changeStatus(value: string) {
    setStatus(value === "" ? undefined : (value as RequestStatus));
    setPage(1); // Süzgeç değişince ilk sayfadan başla
  }

  function confirmAndDelete(request: AdminRequestDto) {
    const question = t("admin.confirmDelete", {
      hospital: request.hospitalName,
      matches: formatNumber(request.matchCount),
    });
    if (!window.confirm(question)) {
      return;
    }
    deleteRequest.mutate(request.id, {
      // Sayfadaki son kayıt silindiyse boş sayfada kalmamak için bir önceki sayfaya dön.
      onSuccess: () => {
        if (data?.items.length === 1 && page > 1) {
          setPage(page - 1);
        }
      },
    });
  }

  return (
    <div className="space-y-4">
      <label className="ui-panel flex flex-wrap items-center gap-3 p-3 text-sm font-medium">
        {t("admin.statusFilter")}
        <select
          value={status ?? ""}
          onChange={(event) => changeStatus(event.target.value)}
          className="ui-field max-w-full"
        >
          <option value="">{t("admin.all")}</option>
          {REQUEST_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`enums.requestStatus.${s}`)}
            </option>
          ))}
        </select>
      </label>

      {deleteRequest.isError && (
        <p role="alert" className="ui-error">
          {resolveTranslatableError(getApiErrorInfo(deleteRequest.error), t)}
        </p>
      )}

      {!data ? (
        <QueryState
          isPending={isPending}
          error={error}
          loadingText={t("admin.requestsLoading")}
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <div
            className="ui-panel admin-table max-w-full overflow-x-auto"
            role="region"
            aria-label={t("admin.requests")}
            tabIndex={0}
          >
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th>{t("admin.hospital")}</th>
                  <th>{t("admin.bloodType")}</th>
                  <th>{t("admin.units")}</th>
                  <th>{t("admin.urgency")}</th>
                  <th>{t("admin.status")}</th>
                  <th>{t("admin.matches")}</th>
                  <th>{t("admin.requester")}</th>
                  <th>{t("admin.date")}</th>
                  <th>
                    <span className="sr-only">{t("admin.action")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((request) => (
                  <tr key={request.id} className="border-t border-border">
                    <td className="max-w-48 font-medium wrap-anywhere">{request.hospitalName}</td>
                    <td>{t(`enums.bloodType.${request.patientBloodType}`)}</td>
                    <td>{formatNumber(request.unitsNeeded)}</td>
                    <td>{t(`enums.urgency.${request.urgency}`)}</td>
                    <td>{t(`enums.requestStatus.${request.status}`)}</td>
                    <td>{formatNumber(request.matchCount)}</td>
                    <td className="max-w-48 wrap-anywhere">{request.requester.name}</td>
                    <td>{formatDate(request.createdAt)}</td>
                    <td className="text-right">
                      <button
                        type="button"
                        disabled={deleteRequest.isPending}
                        onClick={() => confirmAndDelete(request)}
                        aria-label={t("admin.deleteLabel", { hospital: request.hospitalName })}
                        className="min-h-[36px] rounded-lg bg-red-700 px-3 py-1.5 text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {t("admin.delete")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.items.length === 0 && (
              <p className="px-5 py-8 text-center text-muted-foreground">
                {t("admin.requestsEmpty")}
              </p>
            )}
          </div>
          <Pagination page={page} pages={data.pages} total={data.total} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
