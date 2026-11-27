import {
  BLOOD_TYPE_LABELS,
  BLOOD_TYPES,
  MATCH_STATUS_LABELS,
  MATCH_STATUSES,
  REQUEST_STATUS_LABELS,
  REQUEST_STATUSES,
} from "@bdm/shared";
import { useAdminStats } from "@/api/admin";
import BarChart from "@/components/admin/BarChart";
import QueryState from "@/components/admin/QueryState";
import StatCard from "@/components/admin/StatCard";
import { formatKm, formatPercent } from "@/components/admin/format";

// "Özet" sekmesi: sistemin anlık durumu (GET /api/admin/stats).
export default function AdminOverview() {
  const { data: stats, isPending, error, refetch } = useAdminStats();

  if (!stats) {
    return (
      <QueryState
        isPending={isPending}
        error={error}
        loadingText="İstatistikler yükleniyor..."
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label="Toplam bağışçı" value={stats.usersByRole.donor} />
        <StatCard label="Müsait bağışçı" value={stats.availableDonors} />
        <StatCard label="Açık talep" value={stats.requestsByStatus.open} />
        <StatCard
          label="Kabul oranı"
          value={formatPercent(stats.acceptanceRate)}
          hint="Bildirim gidenlerden kabul eden"
        />
        <StatCard
          label="E-posta başarısı"
          value={formatPercent(stats.emailSuccessRate)}
          hint="Gönderilen / denenen"
        />
        <StatCard
          label="Ortalama eşleşme mesafesi"
          value={formatKm(stats.averageMatchDistanceKm)}
          hint="Kuş uçuşu"
        />
      </dl>

      <div className="grid gap-4 lg:grid-cols-3">
        <BarChart
          title="Kan grubuna göre bağışçı"
          items={BLOOD_TYPES.map((type) => ({
            label: BLOOD_TYPE_LABELS[type],
            value: stats.donorsByBloodType[type],
          }))}
        />
        <BarChart
          title="Duruma göre talep"
          items={REQUEST_STATUSES.map((status) => ({
            label: REQUEST_STATUS_LABELS[status],
            value: stats.requestsByStatus[status],
          }))}
        />
        <BarChart
          title="Duruma göre eşleşme"
          items={MATCH_STATUSES.map((status) => ({
            label: MATCH_STATUS_LABELS[status],
            value: stats.matchesByStatus[status],
          }))}
        />
      </div>
    </div>
  );
}
