import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import type { RouteResponse } from "@bdm/shared";
import { useTranslation } from "react-i18next";
import { MapPin, Navigation, ShieldAlert, Users } from "lucide-react";
import { apiClient } from "@/api/client";
import { formatKm, formatNumber } from "@/i18n/format";
import MapZoomControl from "./MapZoomControl";

export interface ResultMapDonor {
  id: string;
  name: string;
  bloodType: string;
  latitude: number;
  longitude: number;
}

export interface ResultMapMatch {
  id: string;
  rank: number;
  status: string;
  distanceKm: number;
  roadDistanceKm: number | null;
  roadDurationMin: number | null;
  distanceSource: string;
  donor: ResultMapDonor;
}

export interface ResultMapRequest {
  id: string;
  latitude: number;
  longitude: number;
  hospitalName: string;
  patientBloodType: string;
  unitsNeeded: number;
  urgency: string;
  searchRadiusKm: number;
}

export interface ResultMapProps {
  request: ResultMapRequest;
  matches: readonly ResultMapMatch[];
  height?: string;
  className?: string;
}

/**
 * Talep konumu için kırmızı raptiye ikonu
 */
function createRequestPin() {
  return L.divIcon({
    className: "bdm-request-pin",
    html: `
      <div style="position: relative; width: 36px; height: 44px; display: flex; flex-direction: column; align-items: center; cursor: pointer;">
        <svg width="36" height="44" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0px 4px 6px rgba(220,38,38,0.5));">
          <path d="M17 0C7.61116 0 0 7.61116 0 17C0 27.25 14.875 40.5417 15.5417 41.125C16.375 41.875 17.625 41.875 18.4583 41.125C19.125 40.5417 34 27.25 34 17C34 7.61116 26.3888 0 17 0Z" fill="#DC2626"/>
          <circle cx="17" cy="16" r="7" fill="#FFFFFF"/>
<text x="17" y="16" text-anchor="middle" dominant-baseline="central" font-size="11" font-weight="bold" fill="#DC2626">H</text>
</svg>
      </div>
    `,
    iconSize: [36, 44],
    iconAnchor: [18, 44],
    popupAnchor: [0, -44],
  });
}

/**
 * Bağışçı için mavi raptiye ikonu (içinde sıra numarasıyla)
 */
function createDonorPin(rank: number, status: string) {
  const isAccepted = status === "accepted" || status === "donated";
  const color = isAccepted ? "#16A34A" : "#2563EB";

  return L.divIcon({
    className: "bdm-donor-pin",
    html: `
      <div style="position: relative; width: 32px; height: 40px; display: flex; flex-direction: column; align-items: center; cursor: pointer;">
        <svg width="32" height="40" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0px 3px 5px ${color}73);">
          <path d="M17 0C7.61116 0 0 7.61116 0 17C0 27.25 14.875 40.5417 15.5417 41.125C16.375 41.875 17.625 41.875 18.4583 41.125C19.125 40.5417 34 27.25 34 17C34 7.61116 26.3888 0 17 0Z" fill="${color}"/>
          <circle cx="17" cy="16" r="7.5" fill="#FFFFFF"/>
<text x="17" y="16" text-anchor="middle" dominant-baseline="central" font-size="11" font-weight="800" fill="${color}">${rank}</text>
</svg>
      </div>
    `,
    iconSize: [32, 40],
    iconAnchor: [16, 40],
    popupAnchor: [0, -40],
  });
}

/**
 * Talep ve bağışçıları kapsayacak şekilde harita sınırlarını ayarlayan kontrolcü
 */
function MapBoundsController({
  request,
  matches,
}: {
  request: ResultMapRequest;
  matches: readonly ResultMapMatch[];
}) {
  const map = useMap();
  const lastFittedRequestId = useRef<string | null>(null);

  useEffect(() => {
    if (lastFittedRequestId.current === request.id) {
      return;
    }

    const points: [number, number][] = [
      [request.latitude, request.longitude],
      ...matches.map((m) => [m.donor.latitude, m.donor.longitude] as [number, number]),
    ];

    if (points.length === 1) {
      map.setView(points[0], 12);
    } else {
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }

    lastFittedRequestId.current = request.id;
  }, [map, request, matches]);

  return null;
}

/**
 * Boyut değişiminde haritanın düzgün render olmasını sağlayan bileşen
 */
function MapResizeObserver() {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);
    return () => clearTimeout(timer);
  }, [map]);
  return null;
}

function DonorRoute({ request, match }: { request: ResultMapRequest; match: ResultMapMatch }) {
  const { t } = useTranslation();
  const { donor } = match;
  const { data, isError } = useQuery({
    queryKey: [
      "match-route",
      request.id,
      match.id,
      donor.latitude,
      donor.longitude,
      request.latitude,
      request.longitude,
    ],
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<RouteResponse>(
        `/requests/${encodeURIComponent(request.id)}/matches/${encodeURIComponent(match.id)}/route`,
        { signal },
      );
      return response.data;
    },
    retry: false,
    staleTime: 30_000,
    gcTime: 0,
  });
  if (!data || isError) {
    return null;
  }

  const { route } = data;
  return (
    <Polyline
      positions={
        route?.coordinates ?? [
          [donor.latitude, donor.longitude],
          [request.latitude, request.longitude],
        ]
      }
      pathOptions={{ color: "#16A34A", weight: 5, dashArray: route ? undefined : "6 8" }}
    >
      <Popup>
        {route
          ? `${formatKm(route.distanceKm)} · ${t("resultMap.minutes", {
              count: formatNumber(route.durationMin),
            })}`
          : t("resultMap.routeUnavailable")}
      </Popup>
    </Polyline>
  );
}

/**
 * H2: Sonuç Haritası Bileşeni (ResultMap)
 *
 * Talep konumunu (kırmızı işaret), eşleşen bağışçıları (mavi işaretler)
 * ve arama yarıçapını (yarıçap dairesi) gösterir.
 */
export default function ResultMap({
  request,
  matches,
  height = "420px",
  className = "",
}: ResultMapProps) {
  const { t } = useTranslation();
  const requestPosition: [number, number] = [request.latitude, request.longitude];
  const radiusMeters = request.searchRadiusKm * 1000;

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-border bg-card shadow-sm ${className}`}
    >
      {/* Harita Başlığı */}
      <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-5 py-3">
        <MapPin className="h-5 w-5 text-red-600" />
        <h3 className="font-semibold text-foreground">{t("resultMap.title")}</h3>
      </div>

      {/* Harita Kapsayıcısı */}
      <div style={{ height }} className="relative w-full">
        <MapContainer
          center={requestPosition}
          zoom={12}
          zoomControl={false}
          scrollWheelZoom={false}
          style={{ width: "100%", height: "100%" }}
          className="z-0"
        >
          <MapZoomControl />
          <TileLayer
            attribution={`&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> ${t("resultMap.contributors")}`}
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapBoundsController request={request} matches={matches} />
          <MapResizeObserver />

          {matches.map((match) =>
            match.status === "accepted" || match.status === "donated" ? (
              <DonorRoute key={match.id} request={request} match={match} />
            ) : null,
          )}

          {/* Arama Yarıçapı Dairesi */}
          <Circle
            center={requestPosition}
            radius={radiusMeters}
            pathOptions={{
              color: "#DC2626",
              weight: 1.5,
              dashArray: "6, 6",
              fillColor: "#DC2626",
              fillOpacity: 0.06,
            }}
          />

          {/* Talep / Hastane İşaretçisi (Kırmızı) */}
          <Marker position={requestPosition} icon={createRequestPin()} title={request.hospitalName}>
            <Popup>
              <div className="space-y-1 p-1 text-xs">
                <div className="flex items-center gap-1 font-bold text-red-600">
                  <ShieldAlert className="h-4 w-4" />
                  <span>{request.hospitalName}</span>
                </div>
                <p>
                  <strong>{t("resultMap.need")}</strong>{" "}
                  {t(`enums.bloodType.${request.patientBloodType}`, {
                    defaultValue: request.patientBloodType,
                  })}{" "}
                  ·{" "}
                  {t("requestDetail.units", {
                    count: request.unitsNeeded,
                    units: formatNumber(request.unitsNeeded),
                  })}
                </p>
                <p>
                  <strong>{t("resultMap.urgency")}</strong>{" "}
                  {t(`enums.urgency.${request.urgency}`, { defaultValue: request.urgency })}
                </p>
                <p className="text-muted-foreground">
                  {t("resultMap.searchRadius")} {formatKm(request.searchRadiusKm)}
                </p>
              </div>
            </Popup>
          </Marker>

          {/* Bağışçı İşaretçileri (Mavi, sıra numaralı) */}
          {matches.map((match) => (
            <Marker
              key={match.id}
              position={[match.donor.latitude, match.donor.longitude]}
              icon={createDonorPin(match.rank, match.status)}
              title={match.donor.name}
            >
              <Popup>
                <div className="space-y-1 p-1 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-blue-600">
                    <Users className="h-4 w-4" />
                    <span>
                      #{formatNumber(match.rank)} {match.donor.name}
                    </span>
                  </div>
                  <p>
                    <strong>{t("matchCard.bloodType")}</strong>{" "}
                    {t(`enums.bloodType.${match.donor.bloodType}`, {
                      defaultValue: match.donor.bloodType,
                    })}
                  </p>

                  {match.roadDistanceKm !== null ? (
                    <p className="flex items-center gap-1 font-semibold text-emerald-700">
                      <Navigation className="h-3 w-3" />
                      <span>
                        {t("resultMap.road")} {formatKm(match.roadDistanceKm)}
                        {match.roadDurationMin !== null &&
                          ` (~${t("resultMap.minutes", { count: formatNumber(match.roadDurationMin) })})`}
                      </span>
                    </p>
                  ) : (
                    <p>
                      <strong>{t("resultMap.straightDistance")}</strong>{" "}
                      {formatKm(match.distanceKm)}
                    </p>
                  )}
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* Harita Lejantı */}
      <div className="flex flex-wrap items-center gap-4 border-t border-border bg-muted/40 px-5 py-3 text-xs font-medium text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-red-600 ring-2 ring-red-200" />
          <span>{t("resultMap.request", { name: request.hospitalName })}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-blue-600 ring-2 ring-blue-200" />
          <span>{t("resultMap.donors", { count: formatNumber(matches.length) })}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-green-600 ring-2 ring-green-200" />
          <span>{t("resultMap.accepted")}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full border border-dashed border-red-500 bg-red-500/20" />
          <span>{t("resultMap.radius", { distance: formatNumber(request.searchRadiusKm) })}</span>
        </div>
      </div>
    </div>
  );
}
