interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
}

// Özet sekmesindeki tek bir sayı kartı: üstte açıklama, altta büyük değer.
export default function StatCard({ label, value, hint }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-2xl font-bold tabular-nums">{value}</dd>
      {hint && <dd className="mt-1 text-xs text-muted-foreground">{hint}</dd>}
    </div>
  );
}
