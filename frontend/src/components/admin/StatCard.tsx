interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
}

// Özet sekmesindeki tek bir sayı kartı: üstte açıklama, altta büyük değer.
export default function StatCard({ label, value, hint }: StatCardProps) {
  return (
    <div className="ui-panel p-4 sm:p-5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-2 break-words text-3xl font-bold tracking-tight text-primary tabular-nums">
        {value}
      </dd>
      {hint && <dd className="mt-1 text-xs text-muted-foreground">{hint}</dd>}
    </div>
  );
}
