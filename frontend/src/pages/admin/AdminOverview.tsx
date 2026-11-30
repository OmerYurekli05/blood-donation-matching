import { BLOOD_TYPES, MATCH_STATUSES, REQUEST_STATUSES } from "@bdm/shared";
import { useTranslation } from "react-i18next";
import { useAdminStats } from "@/api/admin";
import BarChart from "@/components/admin/BarChart";
import QueryState from "@/components/admin/QueryState";
import StatCard from "@/components/admin/StatCard";
import { formatKm, formatPercent } from "@/components/admin/format";
import { formatNumber } from "@/i18n/format";

// "Özet" sekmesi: sistemin anlık durumu (GET /api/admin/stats).
export default function AdminOverview() {
  const { t } = useTranslation();
  const { data: stats, isPending, error, refetch } = useAdminStats();

  if (!stats) {
    return (
      <QueryState
        isPending={isPending}
        error={error}
        loadingText={t("admin.statsLoading")}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <dl className="grid gap-3 min-[360px]:grid-cols-2 md:grid-cols-3">
        <StatCard label={t("admin.donorsTotal")} value={formatNumber(stats.usersByRole.donor)} />
        <StatCard label={t("admin.donorsAvailable")} value={formatNumber(stats.availableDonors)} />
        <StatCard
          label={t("admin.openRequests")}
          value={formatNumber(stats.requestsByStatus.open)}
        />
        <StatCard
          label={t("admin.acceptance")}
          value={formatPercent(stats.acceptanceRate)}
          hint={t("admin.acceptanceHint")}
        />
        <StatCard
          label={t("admin.emailSuccess")}
          value={formatPercent(stats.emailSuccessRate)}
          hint={t("admin.emailHint")}
        />
        <StatCard
          label={t("admin.averageDistance")}
          value={formatKm(stats.averageMatchDistanceKm, 3)}
          hint={t("admin.straightLine")}
        />
      </dl>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <BarChart
          title={t("admin.donorsByBlood")}
          items={BLOOD_TYPES.map((type) => ({
            label: t(`enums.bloodType.${type}`),
            value: stats.donorsByBloodType[type],
          }))}
        />
        <BarChart
          title={t("admin.requestsByStatus")}
          items={REQUEST_STATUSES.map((status) => ({
            label: t(`enums.requestStatus.${status}`),
            value: stats.requestsByStatus[status],
          }))}
        />
        <BarChart
          title={t("admin.matchesByStatus")}
          items={MATCH_STATUSES.map((status) => ({
            label: t(`enums.matchStatus.${status}`),
            value: stats.matchesByStatus[status],
          }))}
        />
      </div>
    </div>
  );
}
