// Admin panelinde sayı ve tarih gösterimi (Türkçe biçim).

const percentFormat = new Intl.NumberFormat("tr-TR", {
  style: "percent",
  maximumFractionDigits: 0,
});

// 0.75 → "%75". Oran hesaplanamıyorsa (veri yok) "—".
export function formatPercent(rate: number | null): string {
  return rate === null ? "—" : percentFormat.format(rate);
}

// 6.4 → "6,4 km". Veri yoksa "—".
export function formatKm(km: number | null): string {
  return km === null ? "—" : `${km.toLocaleString("tr-TR")} km`;
}

// ISO tarih → "24.11.2026"
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("tr-TR");
}
