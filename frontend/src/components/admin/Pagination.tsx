import { useTranslation } from "react-i18next";
import { formatNumber } from "@/i18n/format";

interface PaginationProps {
  page: number;
  pages: number;
  total: number;
  onPageChange: (page: number) => void;
}

// Tablonun altındaki "Önceki / Sonraki" düğmeleri ve "Sayfa 2 / 5 (87 kayıt)" bilgisi.
export default function Pagination({ page, pages, total, onPageChange }: PaginationProps) {
  const { t } = useTranslation();
  const buttonClass =
    "min-h-[44px] rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <nav
      aria-label={t("admin.pages")}
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-sm text-muted-foreground">
        {t("admin.pageSummary", {
          page: formatNumber(pages === 0 ? 0 : page),
          pages: formatNumber(pages),
          total: formatNumber(total),
        })}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          className={buttonClass}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          {t("admin.previous")}
        </button>
        <button
          type="button"
          className={buttonClass}
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
        >
          {t("admin.next")}
        </button>
      </div>
    </nav>
  );
}
