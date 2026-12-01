export type RemainingTimeInfo =
  { kind: "expired" } | { kind: "lessThanHour" } | { kind: "hours"; hours: number };

const HOUR_MS = 60 * 60 * 1000;

export function getRemainingTimeInfo(expiresAt: string, now: Date = new Date()): RemainingTimeInfo {
  const diffMs = new Date(expiresAt).getTime() - now.getTime();
  if (!Number.isFinite(diffMs) || diffMs <= 0) {
    return { kind: "expired" };
  }
  if (diffMs < HOUR_MS) {
    return { kind: "lessThanHour" };
  }
  return { kind: "hours", hours: Math.ceil(diffMs / HOUR_MS) };
}

export function buildDirectionsUrl(latitude: number, longitude: number): string {
  return `https://www.openstreetmap.org/directions?to=${latitude},${longitude}`;
}
