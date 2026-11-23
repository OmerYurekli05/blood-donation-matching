import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import {
  BLOOD_TYPE_LABELS,
  URGENCY_LABELS,
  REQUEST_STATUS_LABELS,
  type BloodRequestDto,
} from "@bdm/shared";
import { apiClient } from "@/api/client";
import { getApiErrorMessage } from "@/api/errors";

export default function MyRequests() {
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
        <p role="status">Talepleriniz yükleniyor...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-6 sm:px-6">
        <h1 className="text-2xl font-bold">Taleplerim</h1>
        <p role="alert" className="text-red-600">
          {getApiErrorMessage(error)}
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="min-h-[44px] rounded-lg bg-blue-600 px-4 py-2.5 text-white hover:bg-blue-700"
        >
          Tekrar Dene
        </button>
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6">
        <h1 className="text-2xl font-bold">Taleplerim</h1>
        <p className="text-muted-foreground">Henüz talep oluşturmadınız.</p>
        <Link
          to="/requests/new"
          className="inline-flex min-h-[44px] items-center rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700"
        >
          Talep Oluştur
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Taleplerim</h1>

        <Link
          to="/requests/new"
          className="inline-flex min-h-[44px] items-center rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700"
        >
          + Talep Oluştur
        </Link>
      </div>

      <div className="space-y-4">
        {updateStatusMutation.isError && (
          <p role="alert" className="text-sm text-red-600">
            {getApiErrorMessage(updateStatusMutation.error)}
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
                  {REQUEST_STATUS_LABELS[request.status]}
                </span>
              </div>

              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <p>
                  <strong>Kan Grubu:</strong> {BLOOD_TYPE_LABELS[request.patientBloodType]}
                </p>
                <p>
                  <strong>Ünite:</strong> {request.unitsNeeded}
                </p>
                <p>
                  <strong>Aciliyet:</strong> {URGENCY_LABELS[request.urgency]}
                </p>
                <p>
                  <strong>Eşleşen Bağışçı:</strong> {request.matchCount}
                </p>
                <p>
                  <strong>Oluşturulma:</strong>{" "}
                  {new Date(request.createdAt).toLocaleDateString("tr-TR")}
                </p>
              </div>

              <Link
                to={`/requests/${request.id}`}
                className="inline-flex min-h-[44px] items-center text-sm font-semibold text-blue-600 hover:underline"
              >
                Talep Detayını Gör →
              </Link>
              {request.status === "open" && (
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={updateStatusMutation.isPending}
                    onClick={() => {
                      if (
                        window.confirm(
                          "Bu talebi karşılandı olarak kapatmak istediğinize emin misiniz?",
                        )
                      ) {
                        updateStatusMutation.mutate({
                          id: request.id,
                          status: "fulfilled",
                        });
                      }
                    }}
                    className="min-h-[44px] rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Karşılandı olarak kapat
                  </button>

                  <button
                    type="button"
                    disabled={updateStatusMutation.isPending}
                    onClick={() => {
                      if (window.confirm("Bu talebi iptal etmek istediğinize emin misiniz?")) {
                        updateStatusMutation.mutate({
                          id: request.id,
                          status: "cancelled",
                        });
                      }
                    }}
                    className="min-h-[44px] rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    İptal et
                  </button>
                </div>
              )}
            </div>
          ))}
      </div>
    </div>
  );
}
