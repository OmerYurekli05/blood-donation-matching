import { useState } from "react";
import {
  BLOOD_TYPE_LABELS,
  REQUEST_STATUS_LABELS,
  REQUEST_STATUSES,
  URGENCY_LABELS,
  type AdminRequestDto,
  type RequestStatus,
} from "@bdm/shared";
import { useAdminRequests, useDeleteRequest } from "@/api/admin";
import { getApiErrorMessage } from "@/api/errors";
import Pagination from "@/components/admin/Pagination";
import QueryState from "@/components/admin/QueryState";
import { formatDate } from "@/components/admin/format";

// "Talepler" sekmesi: durum süzgeçli, sayfalı talep tablosu ve sahte talebi silme.
export default function AdminRequests() {
  const [status, setStatus] = useState<RequestStatus | undefined>(undefined);
  const [page, setPage] = useState(1);
  const { data, isPending, error, refetch } = useAdminRequests({ status, page });
  const deleteRequest = useDeleteRequest();

  function changeStatus(value: string) {
    setStatus(value === "" ? undefined : (value as RequestStatus));
    setPage(1); // Süzgeç değişince ilk sayfadan başla
  }

  function confirmAndDelete(request: AdminRequestDto) {
    const question =
      `"${request.hospitalName}" talebi ve ${request.matchCount} eşleşmesi kalıcı olarak silinsin mi? ` +
      "Bu işlem geri alınamaz.";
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
        Durum:
        <select
          value={status ?? ""}
          onChange={(event) => changeStatus(event.target.value)}
          className="min-h-[44px] rounded-lg border border-border bg-background px-3"
        >
          <option value="">Tümü</option>
          {REQUEST_STATUSES.map((s) => (
            <option key={s} value={s}>
              {REQUEST_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </label>

      {deleteRequest.isError && (
        <p role="alert" className="text-sm text-red-600">
          {getApiErrorMessage(deleteRequest.error)}
        </p>
      )}

      {!data ? (
        <QueryState
          isPending={isPending}
          error={error}
          loadingText="Talepler yükleniyor..."
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-3 py-2">Hastane</th>
                  <th className="px-3 py-2">Kan grubu</th>
                  <th className="px-3 py-2">Ünite</th>
                  <th className="px-3 py-2">Aciliyet</th>
                  <th className="px-3 py-2">Durum</th>
                  <th className="px-3 py-2">Eşleşme</th>
                  <th className="px-3 py-2">Talep eden</th>
                  <th className="px-3 py-2">Tarih</th>
                  <th className="px-3 py-2">
                    <span className="sr-only">İşlem</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((request) => (
                  <tr key={request.id} className="border-t border-border">
                    <td className="px-3 py-2 font-medium">{request.hospitalName}</td>
                    <td className="px-3 py-2">{BLOOD_TYPE_LABELS[request.patientBloodType]}</td>
                    <td className="px-3 py-2">{request.unitsNeeded}</td>
                    <td className="px-3 py-2">{URGENCY_LABELS[request.urgency]}</td>
                    <td className="px-3 py-2">{REQUEST_STATUS_LABELS[request.status]}</td>
                    <td className="px-3 py-2">{request.matchCount}</td>
                    <td className="px-3 py-2">{request.requester.name}</td>
                    <td className="px-3 py-2">{formatDate(request.createdAt)}</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        disabled={deleteRequest.isPending}
                        onClick={() => confirmAndDelete(request)}
                        aria-label={`${request.hospitalName} talebini sil`}
                        className="min-h-[36px] rounded-lg bg-red-600 px-3 py-1.5 text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Sil
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.items.length === 0 && (
              <p className="p-4 text-muted-foreground">Bu süzgece uyan talep yok.</p>
            )}
          </div>
          <Pagination page={page} pages={data.pages} total={data.total} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
