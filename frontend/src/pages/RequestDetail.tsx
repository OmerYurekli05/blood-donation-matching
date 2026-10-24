
import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "react-router";
import {
  BLOOD_TYPE_LABELS,
  URGENCY_LABELS,
  REQUEST_STATUS_LABELS,
  MATCH_STATUS_LABELS,
  DISTANCE_SOURCE_LABELS,
  type BloodRequestResponse,
  type MatchesResponse,
} from "@bdm/shared";
import { apiClient } from "@/api/client";
import { getApiErrorMessage } from "@/api/errors";

export default function RequestDetail() {
  const { id } = useParams<{ id: string }>();

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["request", id],
    queryFn: async () => {
      const response = await apiClient.get<BloodRequestResponse>(
        `/requests/${encodeURIComponent(id!)}`
      );
      return response.data.request;
    },
    enabled: Boolean(id),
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
        `/requests/${encodeURIComponent(id!)}/matches`
      );
      return response.data;
    },
    enabled: Boolean(id),
  });

  if (!id) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <p role="alert" className="text-red-600">
          Talep kimliği bulunamadı.
        </p>
      </div>
    );
  }

  if (isPending) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <p role="status">Talep bilgileri yükleniyor...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 p-6">
        <h1 className="text-2xl font-bold">Talep Detayı</h1>
        <p role="alert" className="text-red-600">
          {getApiErrorMessage(error)}
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="rounded-lg bg-blue-600 px-4 py-2 text-white"
        >
          Tekrar Dene
        </button>
      </div>
    );
  }

  const request = data;
  const sortedMatches = matchesData
    ? [...matchesData.matches].sort((a, b) => a.rank - b.rank)
    : [];

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="space-y-2">
        <Link
          to="/"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          ← Ana Sayfaya Dön
        </Link>

        <h1 className="text-3xl font-bold tracking-tight">
          Kan Talebi Detayı
        </h1>

        <p className="text-muted-foreground">
          Talep numarası: {request.id}
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">
            {request.hospitalName}
          </h2>

          <span className="rounded-full bg-muted px-4 py-2 text-sm font-semibold">
            {REQUEST_STATUS_LABELS[request.status]}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <DetailItem
            label="İhtiyaç Duyulan Kan Grubu"
            value={BLOOD_TYPE_LABELS[request.patientBloodType]}
          />

          <DetailItem
            label="İhtiyaç Duyulan Ünite"
            value={`${request.unitsNeeded} ünite`}
          />

          <DetailItem
            label="Aciliyet Seviyesi"
            value={URGENCY_LABELS[request.urgency]}
          />

          <DetailItem
            label="Eşleşen Bağışçı Sayısı"
            value={String(request.matchCount)}
          />

          <DetailItem
            label="Arama Yarıçapı"
            value={`${request.searchRadiusKm} km`}
          />

          <DetailItem
            label="Talep Durumu"
            value={REQUEST_STATUS_LABELS[request.status]}
          />

          <DetailItem
            label="Oluşturulma Tarihi"
            value={formatDate(request.createdAt)}
          />

          <DetailItem
            label="Son Geçerlilik Tarihi"
            value={formatDate(request.expiresAt)}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <h2 className="mb-4 text-xl font-semibold">
          Hastane Konumu
        </h2>

        <p className="text-sm text-muted-foreground">
          Enlem: {request.latitude.toFixed(6)}
        </p>

        <p className="text-sm text-muted-foreground">
          Boylam: {request.longitude.toFixed(6)}
        </p>

        <a
          href={`https://www.google.com/maps/search/?api=1&query=${request.latitude},${request.longitude}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
        >
          Konumu Haritada Aç
        </a>
      </div>

      {/* Eşleşen Bağışçılar */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <h2 className="mb-4 text-xl font-semibold">Eşleşen Bağışçılar</h2>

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
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700"
            >
              Tekrar Dene
            </button>
          </div>
        )}

        {!isMatchesPending && !isMatchesError && sortedMatches.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Bu talep için henüz eşleşen bağışçı bulunamadı.
          </p>
        )}

        {!isMatchesPending && !isMatchesError && sortedMatches.length > 0 && (
          <div className="space-y-4">
            {sortedMatches.map((match) => (
              <div
                key={match.id}
                className="rounded-xl border border-border bg-muted/30 p-4"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                      {match.rank}
                    </span>
                    <span className="font-semibold">{match.donor.name}</span>
                  </div>
                  <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                    {MATCH_STATUS_LABELS[match.status]}
                  </span>
                </div>

                <div className="grid gap-2 sm:grid-cols-2 text-sm text-muted-foreground">
                  <div>
                    <span className="font-medium text-foreground">Kan Grubu: </span>
                    {BLOOD_TYPE_LABELS[match.donor.bloodType]}
                  </div>

                  <div>
                    <span className="font-medium text-foreground">Mesafe Kaynağı: </span>
                    {DISTANCE_SOURCE_LABELS[match.distanceSource]}
                  </div>

                  <div>
                    <span className="font-medium text-foreground">Kuş Uçuşu Mesafe: </span>
                    {match.distanceKm.toFixed(1)} km
                  </div>

                  {match.roadDistanceKm !== null && (
                    <div>
                      <span className="font-medium text-foreground">Yol Mesafesi: </span>
                      {match.roadDistanceKm.toFixed(1)} km
                    </div>
                  )}

                  {match.roadDurationMin !== null && (
                    <div>
                      <span className="font-medium text-foreground">Tahmini Süre: </span>
                      {match.roadDurationMin} dakika
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-muted/50 p-4">
      <p className="mb-1 text-sm text-muted-foreground">{label}</p>
      <p className="text-lg font-semibold">{value}</p>
    </div>
  );
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(value));
}
