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
      <label className="flex items-center gap-2 text-sm">
        {t("admin.statusFilter")}
        <select
          value={status ?? ""}
          onChange={(event) => changeStatus(event.target.value)}
          className="min-h-[44px] rounded-lg border border-border bg-background px-3"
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
        <p role="alert" className="text-sm text-red-600">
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
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-3 py-2">{t("admin.hospital")}</th>
                  <th className="px-3 py-2">{t("admin.bloodType")}</th>
                  <th className="px-3 py-2">{t("admin.units")}</th>
                  <th className="px-3 py-2">{t("admin.urgency")}</th>
                  <th className="px-3 py-2">{t("admin.status")}</th>
                  <th className="px-3 py-2">{t("admin.matches")}</th>
                  <th className="px-3 py-2">{t("admin.requester")}</th>
                  <th className="px-3 py-2">{t("admin.date")}</th>
                  <th className="px-3 py-2">
                    <span className="sr-only">{t("admin.action")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((request) => (
                  <tr key={request.id} className="border-t border-border">
                    <td className="px-3 py-2 font-medium">{request.hospitalName}</td>
                    <td className="px-3 py-2">
                      {t(`enums.bloodType.${request.patientBloodType}`)}
                    </td>
                    <td className="px-3 py-2">{formatNumber(request.unitsNeeded)}</td>
                    <td className="px-3 py-2">{t(`enums.urgency.${request.urgency}`)}</td>
                    <td className="px-3 py-2">{t(`enums.requestStatus.${request.status}`)}</td>
                    <td className="px-3 py-2">{formatNumber(request.matchCount)}</td>
                    <td className="px-3 py-2">{request.requester.name}</td>
                    <td className="px-3 py-2">{formatDate(request.createdAt)}</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        disabled={deleteRequest.isPending}
                        onClick={() => confirmAndDelete(request)}
                        aria-label={t("admin.deleteLabel", { hospital: request.hospitalName })}
                        className="min-h-[36px] rounded-lg bg-red-600 px-3 py-1.5 text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {t("admin.delete")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.items.length === 0 && (
              <p className="p-4 text-muted-foreground">{t("admin.requestsEmpty")}</p>
            )}
          </div>
          <Pagination page={page} pages={data.pages} total={data.total} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
