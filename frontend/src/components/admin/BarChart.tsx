import { formatNumber } from "@/i18n/format";

export interface BarChartItem {
  label: string;
  value: number;
}

interface BarChartProps {
  title: string;
  items: BarChartItem[];
}

// Paket gerektirmeyen yatay çubuk grafik. Her satırda etiket ve sayı yazılı olduğu için
// ekran okuyucu ve renk körlüğünde de okunur; çubuğun kendisi yalnızca görsel (aria-hidden).
// Çubuk uzunluğu en büyük değere göre oranlanır.
export default function BarChart({ title, items }: BarChartProps) {
  const max = Math.max(...items.map((item) => item.value), 0);

  return (
    <figure className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <figcaption className="mb-3 font-semibold">{title}</figcaption>
      <ul className="space-y-2">
        {items.map((item) => {
          const widthPercent = max === 0 ? 0 : (item.value / max) * 100;
          return (
            <li key={item.label} className="grid grid-cols-[8.5rem_1fr_2.5rem] items-center gap-2">
              <span className="truncate text-sm">{item.label}</span>
              <span className="h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <span
                  className="block h-full rounded-full bg-primary"
                  style={{ width: `${widthPercent}%` }}
                />
              </span>
              <span className="text-right text-sm font-medium tabular-nums">
                {formatNumber(item.value)}
              </span>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}
