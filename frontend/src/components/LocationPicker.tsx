import { useTranslation } from "react-i18next";
import { formatCoordinates, formatNumber } from "@/i18n/format";
import { useEffect, useMemo, useState } from "react";
import {
  Circle,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import { Crosshair, MapPin, Navigation, RotateCcw } from "lucide-react";
import { Button } from "./ui/button";
import MapZoomControl from "./MapZoomControl";
import {
  type Coordinates,
  DEFAULT_ADANA_CENTER,
  LOW_ACCURACY_THRESHOLD_METERS,
  PRESET_LOCATIONS,
} from "./location-constants";

export type { Coordinates };

export interface LocationPickerProps {
  /**
   * Seçili konum koordinatları
   */
  value?: Coordinates | null;
  /**
   * Konum seçildiğinde veya güncellendiğinde çağrılan fonksiyon
   */
  onChange?: (coords: Coordinates) => void;
  /**
   * Harita başlangıç merkezi [enlem, boylam] (Varsayılan: Adana Merkez)
   */
  initialCenter?: [number, number];
  /**
   * Harita başlangıç yakınlaştırma seviyesi
   */
  initialZoom?: number;
  /**
   * Harita kapsayıcı yüksekliği (CSS string)
   */
  height?: string;
  /**
   * Salt okunur / devre dışı modu
   */
  disabled?: boolean;
  /**
   * Bileşen başlığı
   */
  label?: string;
  /**
   * Yardımcı bilgilendirme metni
   */
  helperText?: string;
  /**
   * Manuel enlem/boylam girdi kutularını göster/gizle
   */
  showInputs?: boolean;
  /**
   * Hızlı konum ön ayarlarını göster/gizle
   */
  showPresets?: boolean;
  /**
   * Özel kapsayıcı CSS sınıfı
   */
  className?: string;
  /**
   * İşaretçi iğne rengi (varsayılan: kırmızı)
   */
  pinColor?: string;
}

/**
 * Modern, vektörel SVG tabanlı Leaflet DivIcon üretici
 */
function createCustomPin(color: string) {
  return L.divIcon({
    className: "bdm-map-pin",
    html: `
      <div style="position: relative; width: 34px; height: 42px; display: flex; flex-direction: column; align-items: center; cursor: pointer;">
        <svg width="34" height="42" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0px 4px 6px rgba(0,0,0,0.35));">
          <path d="M17 0C7.61116 0 0 7.61116 0 17C0 27.25 14.875 40.5417 15.5417 41.125C16.375 41.875 17.625 41.875 18.4583 41.125C19.125 40.5417 34 27.25 34 17C34 7.61116 26.3888 0 17 0Z" fill="${color}"/>
          <circle cx="17" cy="16" r="6.5" fill="#FFFFFF"/>
        </svg>
      </div>
    `,
    iconSize: [34, 42],
    iconAnchor: [17, 42],
    popupAnchor: [0, -42],
  });
}

/**
 * Haritaya tıklandığında koordinatı yakalayan iç bileşen
 */
function MapClickHandler({
  onSelect,
  disabled,
}: {
  onSelect: (coords: Coordinates) => void;
  disabled?: boolean;
}) {
  useMapEvents({
    click(e) {
      if (!disabled) {
        onSelect({
          latitude: Number(e.latlng.lat.toFixed(6)),
          longitude: Number(e.latlng.lng.toFixed(6)),
        });
      }
    },
  });
  return null;
}

/**
 * Dışarıdan veya ön ayarlardan konum değiştiğinde haritayı o noktaya uçuran bileşen
 */
function MapCenterController({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, Math.max(map.getZoom(), 13), { duration: 0.6 });
  }, [center, map]);
  return null;
}

/**
 * Harita ilk yüklendiğinde ve boyut değiştiğinde tile kırılmalarını önleyen bileşen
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

/**
 * H1: Haritadan Konum Seçme Bileşeni (LocationPicker)
 *
 * Kullanıcı haritaya tıklayarak veya işaretçiyi sürükleyerek konum seçebilir.
 * GPS ile "Konumumu Bul" desteği ve manuel enlem/boylam girdi senkronizasyonu içerir.
 */
export default function LocationPicker({
  value,
  onChange,
  initialCenter = DEFAULT_ADANA_CENTER,
  initialZoom = 12,
  height = "380px",
  disabled = false,
  label,
  helperText,
  showInputs = true,
  showPresets = true,
  className = "",
  pinColor = "#dc2626", // Kırmızı pin (kan bağışı teması)
}: LocationPickerProps) {
  const { t } = useTranslation();
  const resolvedLabel = label ?? t("locationPicker.label");
  const resolvedHelperText = helperText ?? t("locationPicker.helperText");
  // Haritanın merkez odak noktası
  const currentCenter: [number, number] = useMemo(() => {
    if (value && Number.isFinite(value.latitude) && Number.isFinite(value.longitude)) {
      return [value.latitude, value.longitude];
    }
    return initialCenter;
  }, [value, initialCenter]);

  // Manuel girdi alanları için yerel durum (kullanıcı yazarken taslak, yoksa value'dan türetilir)
  const [draftLat, setDraftLat] = useState<string | null>(null);
  const [draftLng, setDraftLng] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [lowAccuracyMeters, setLowAccuracyMeters] = useState<number | null>(null);

  const latDisplay = draftLat ?? (value ? value.latitude.toFixed(6) : "");
  const lngDisplay = draftLng ?? (value ? value.longitude.toFixed(6) : "");

  const markerIcon = useMemo(() => createCustomPin(pinColor), [pinColor]);

  const handleSelectCoords = (coords: Coordinates) => {
    if (disabled) return;
    setLocationError(null);
    setLowAccuracyMeters(null);
    setDraftLat(null);
    setDraftLng(null);
    onChange?.(coords);
  };

  // Manuel girdi uygulayıcı
  const applyManualInputs = () => {
    const lat = parseFloat(latDisplay);
    const lng = parseFloat(lngDisplay);

    if (isNaN(lat) || lat < -90 || lat > 90) {
      setLocationError("locationPicker.latitudeError");
      return;
    }
    if (isNaN(lng) || lng < -180 || lng > 180) {
      setLocationError("locationPicker.longitudeError");
      return;
    }

    setLocationError(null);
    setDraftLat(null);
    setDraftLng(null);
    handleSelectCoords({ latitude: lat, longitude: lng });
  };

  // Cihazın mevcut GPS konumunu alma
  const handleGetCurrentLocation = () => {
    if (disabled || !navigator.geolocation) {
      setLocationError("locationPicker.unsupported");
      return;
    }

    setIsLocating(true);
    setLocationError(null);
    setLowAccuracyMeters(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        const coords = {
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
        };
        const accuracy = position.coords.accuracy;
        handleSelectCoords(coords);
        if (Number.isFinite(accuracy) && accuracy > LOW_ACCURACY_THRESHOLD_METERS) {
          setLowAccuracyMeters(accuracy);
        }
      },
      (error) => {
        setIsLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          setLocationError("locationPicker.permissionDenied");
        } else {
          setLocationError("locationPicker.locationUnavailable");
        }
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const handleClear = () => {
    if (disabled) return;
    setDraftLat(null);
    setDraftLng(null);
    setLocationError(null);
    setLowAccuracyMeters(null);
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Başlık ve Eylem Çubuğu */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          {resolvedLabel && (
            <label className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              <MapPin className="size-4 text-destructive" />
              {resolvedLabel}
            </label>
          )}
          {resolvedHelperText && (
            <p className="text-xs text-muted-foreground mt-0.5">{resolvedHelperText}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleGetCurrentLocation}
            disabled={disabled || isLocating}
            className="min-h-11 text-sm gap-1"
            title={t("locationPicker.findLocationTitle")}
          >
            <Navigation className={`size-3.5 ${isLocating ? "motion-safe:animate-spin" : ""}`} />
            {isLocating ? t("locationPicker.locating") : t("locationPicker.findLocation")}
          </Button>

          {value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClear}
              disabled={disabled}
              className="min-h-11 text-sm text-muted-foreground hover:text-foreground"
              title={t("locationPicker.resetTitle")}
            >
              <RotateCcw className="size-3" />
              {t("locationPicker.reset")}
            </Button>
          )}
        </div>
      </div>

      {/* Hata Uyarısı */}
      {locationError && <div className="ui-error">{t(locationError)}</div>}

      {/* Harita Kapsayıcısı */}
      <div
        className="ui-panel relative isolate overflow-hidden focus-within:ring-2 focus-within:ring-ring"
        style={{ height }}
      >
        <MapContainer
          center={currentCenter}
          zoom={initialZoom}
          zoomControl={false}
          scrollWheelZoom={!disabled}
          dragging={!disabled}
          style={{ width: "100%", height: "100%", zIndex: 1 }}
        >
          <MapZoomControl />
          {/* OpenStreetMap Standart Karo Katmanı (Ücretsiz, API Key Gerekmez) */}
          <TileLayer
            attribution={`&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> ${t("resultMap.contributors")}`}
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapClickHandler onSelect={handleSelectCoords} disabled={disabled} />
          <MapCenterController center={currentCenter} />
          <MapResizeObserver />

          {/* {t("locationPicker.selectedLocation")} İşaretçisi */}
          {value && Number.isFinite(value.latitude) && Number.isFinite(value.longitude) && (
            <>
              <Marker
                position={[value.latitude, value.longitude]}
                draggable={!disabled}
                icon={markerIcon}
                eventHandlers={{
                  dragend: (e) => {
                    const marker = e.target;
                    const pos = marker.getLatLng();
                    handleSelectCoords({
                      latitude: Number(pos.lat.toFixed(6)),
                      longitude: Number(pos.lng.toFixed(6)),
                    });
                  },
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1 p-0.5">
                    <p className="font-semibold text-foreground flex items-center gap-1">
                      <MapPin className="size-3.5 text-destructive inline" />
                      {t("locationPicker.selectedLocation")}
                    </p>
                    <p className="text-muted-foreground font-mono">
                      {formatCoordinates(value.latitude, 5)} ·{" "}
                      {formatCoordinates(value.longitude, 5)}
                    </p>
                    {!disabled && (
                      <p className="text-[10px] text-muted-foreground italic">
                        {t("locationPicker.dragHint")}
                      </p>
                    )}
                  </div>
                </Popup>
              </Marker>

              {/* Seçilen konum etrafında hafif görsel halka */}
              <Circle
                center={[value.latitude, value.longitude]}
                radius={300}
                pathOptions={{
                  color: pinColor,
                  fillColor: pinColor,
                  fillOpacity: 0.12,
                  weight: 1.5,
                  dashArray: "4 4",
                }}
              />
            </>
          )}
        </MapContainer>

        {/* Harita Üstü Seçili Durum Rozeti */}
        <div className="absolute bottom-3 left-3 z-[1000] pointer-events-none">
          {value ? (
            <div className="bg-background/90 backdrop-blur-md border border-border px-3 py-1.5 rounded-lg shadow-sm text-xs font-medium flex items-center gap-2">
              <span className="size-2 rounded-full bg-emerald-600" />
              <span>
                {formatCoordinates(value.latitude, 4)} · {formatCoordinates(value.longitude, 4)}
              </span>
            </div>
          ) : (
            <div className="bg-background/85 backdrop-blur-md border border-border px-3 py-1.5 rounded-lg shadow-sm text-xs text-muted-foreground flex items-center gap-1.5">
              <Crosshair className="size-3.5 text-muted-foreground" />
              {t("locationPicker.clickHint")}
            </div>
          )}
        </div>
      </div>

      {/* Yaklaşık Konum Uyarısı */}
      {lowAccuracyMeters !== null && (
        <div
          role="alert"
          className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900"
        >
          {t("locationPicker.approximateLocationWarning", {
            km: formatNumber(lowAccuracyMeters / 1000, { maximumFractionDigits: 1 }),
          })}
        </div>
      )}

      {/* Ön Tanımlı Referans Konumları (Demo ve Hızlı Seçim Kolaylığı) */}
      {showPresets && !disabled && (
        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-muted-foreground">
            {t("locationPicker.quickSelect")}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_LOCATIONS.map((preset) => {
              const isSelected =
                value &&
                Math.abs(value.latitude - preset.coords.latitude) < 0.0001 &&
                Math.abs(value.longitude - preset.coords.longitude) < 0.0001;

              return (
                <button
                  key={preset.name}
                  type="button"
                  aria-pressed={Boolean(isSelected)}
                  onClick={() => handleSelectCoords(preset.coords)}
                  className={`min-h-9 rounded-lg border px-3 py-1 text-sm motion-safe:transition-colors ${
                    isSelected
                      ? "border-primary bg-primary font-semibold text-primary-foreground shadow-sm"
                      : "bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground border-border"
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Manuel Koordinat Giriş / İnce Ayar Kutuları */}
      {showInputs && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <div>
            <label className="text-[11px] text-muted-foreground block mb-1">
              {t("locationPicker.latitude")}
            </label>
            <input
              type="number"
              step="0.000001"
              value={latDisplay}
              disabled={disabled}
              onChange={(e) => setDraftLat(e.target.value)}
              onBlur={applyManualInputs}
              onKeyDown={(e) => e.key === "Enter" && applyManualInputs()}
              placeholder="36.9914"
              className="ui-field w-full font-mono"
            />
          </div>
          <div>
            <label className="text-[11px] text-muted-foreground block mb-1">
              {t("locationPicker.longitude")}
            </label>
            <input
              type="number"
              step="0.000001"
              value={lngDisplay}
              disabled={disabled}
              onChange={(e) => setDraftLng(e.target.value)}
              onBlur={applyManualInputs}
              onKeyDown={(e) => e.key === "Enter" && applyManualInputs()}
              placeholder="35.3308"
              className="ui-field w-full font-mono"
            />
          </div>
        </div>
      )}
    </div>
  );
}
