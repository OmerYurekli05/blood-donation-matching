import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "react-router";
import {
  BLOOD_TYPE_LABELS,
  URGENCY_LABELS,
  REQUEST_STATUS_LABELS,
  type BloodRequestResponse,
  type MatchDto,
  type MatchesResponse,
} from "@bdm/shared";
import { apiClient } from "@/api/client";
import { getApiErrorMessage } from "@/api/errors";
import { ResultMap } from "@/components";
import MatchCard from "@/components/MatchCard";
import { summarizeMatches } from "./requestDetailUtils";

const AUTO_REFRESH_INTERVAL_MS = 15_000;

export default function RequestDetail() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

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
      `${match.donor.name} adlı bağışçının bağış yaptığını onaylıyor musunuz?`,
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
          Talep kimliği bulunamadı.
        </p>
      </div>
    );
  }

  if (isPending) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        <p role="status">Talep bilgileri yükleniyor...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-6 sm:px-6">
        <h1 className="text-2xl font-bold">Talep Detayı</h1>
        <p role="alert" className="text-red-600">
          {getApiErrorMessage(error)}
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="min-h-[44px] rounded-lg bg-blue-600 px-4 py-2.5 text-white"
        >
          Tekrar Dene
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
          ← Taleplerime dön
        </Link>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Kan Talebi Detayı</h1>

        <p className="break-all text-sm text-muted-foreground">Talep numarası: {request.id}</p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold sm:text-2xl">{request.hospitalName}</h2>

          <span className="rounded-full bg-muted px-4 py-2 text-sm font-semibold">
            {REQUEST_STATUS_LABELS[request.status]}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <DetailItem
            label="İhtiyaç Duyulan Kan Grubu"
            value={BLOOD_TYPE_LABELS[request.patientBloodType]}
          />

          <DetailItem label="İhtiyaç Duyulan Ünite" value={`${request.unitsNeeded} ünite`} />

          <DetailItem label="Aciliyet Seviyesi" value={URGENCY_LABELS[request.urgency]} />

          <DetailItem label="Eşleşen Bağışçı Sayısı" value={String(request.matchCount)} />

          <DetailItem label="Arama Yarıçapı" value={`${request.searchRadiusKm} km`} />

          <DetailItem label="Talep Durumu" value={REQUEST_STATUS_LABELS[request.status]} />

          <DetailItem label="Oluşturulma Tarihi" value={formatDate(request.createdAt)} />

          <DetailItem label="Son Geçerlilik Tarihi" value={formatDate(request.expiresAt)} />
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 text-lg font-semibold sm:text-xl">Hastane Konumu</h2>

        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
          <span>Enlem: {request.latitude.toFixed(6)}</span>
          <span>Boylam: {request.longitude.toFixed(6)}</span>
        </div>

        <a
          href={`https://www.google.com/maps/search/?api=1&query=${request.latitude},${request.longitude}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700"
        >
          Konumu Haritada Aç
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
          <h2 className="text-lg font-semibold sm:text-xl">Eşleşen Bağışçılar</h2>
          {request.status === "open" && (
            <span className="text-xs text-muted-foreground">15 sn&apos;de bir yenilenir</span>
          )}
        </div>
        <p className="mb-4 text-sm text-muted-foreground">
          En yakın adaylar için OSRM ile yol mesafesi ve tahmini süre hesaplanır; diğerleri kuş
          uçuşudur.
        </p>

        {isMatchesPending && (
          <p role="status" className="text-sm text-muted-foreground">
            Bağışçılar yükleniyor...
          </p>
        )}

        {isMatchesError && (
          <div className="space-y-3">
            <p role="alert" className="text-sm text-red-600">
              {getApiErrorMessage(matchesError)}
            </p>
            <button
              type="button"
              onClick={() => void refetchMatches()}
              className="min-h-[44px] rounded-lg bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700"
            >
              Tekrar Dene
            </button>
          </div>
        )}

        {markDonatedMutation.isError && (
          <p role="alert" className="mb-4 text-sm text-red-600">
            {getApiErrorMessage(markDonatedMutation.error)}
          </p>
        )}

        {!isMatchesPending && !isMatchesError && sortedMatches.length === 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            50 km içinde uyumlu bağışçı bulunamadı. Yeni uygun bağışçı kaydolursa otomatik olarak
            bildirim gönderilecek.
          </div>
        )}

        {!isMatchesPending && !isMatchesError && sortedMatches.length > 0 && (
          <>
            <p
              data-testid="match-summary"
              className="mb-4 rounded-xl bg-muted/60 px-4 py-2.5 text-sm font-medium text-foreground"
            >
              {summary.notified} kişiye bildirim gitti · {summary.accepted} kabul ·{" "}
              {summary.declined} ret · {summary.pending} sırada bekliyor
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

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(value));
}
