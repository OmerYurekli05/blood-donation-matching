import i18n from "./index";

function locale(): string {
  return i18n.resolvedLanguage === "en" ? "en-US" : "tr-TR";
}

export function formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(locale(), options).format(value);
}

export function formatKm(km: number | null, maximumFractionDigits = 1): string {
  return km === null ? "—" : `${formatNumber(km, { maximumFractionDigits })} km`;
}

export function formatPercent(rate: number | null): string {
  return rate === null ? "—" : formatNumber(rate, { style: "percent", maximumFractionDigits: 0 });
}

export function formatDate(iso: string, options?: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(locale(), options).format(new Date(iso));
}

export function formatTime(iso: string): string {
  return formatDate(iso, { hour: "2-digit", minute: "2-digit" });
}

export function formatCoordinates(value: number, digits: number): string {
  return formatNumber(value, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: false,
  });
}
