interface PaginationProps {
  page: number;
  pages: number;
  total: number;
  onPageChange: (page: number) => void;
}

// Tablonun altındaki "Önceki / Sonraki" düğmeleri ve "Sayfa 2 / 5 (87 kayıt)" bilgisi.
export default function Pagination({ page, pages, total, onPageChange }: PaginationProps) {
  const buttonClass =
    "min-h-[44px] rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <nav aria-label="Sayfalar" className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">
        Sayfa {pages === 0 ? 0 : page} / {pages} ({total} kayıt)
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          className={buttonClass}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Önceki
        </button>
        <button
          type="button"
          className={buttonClass}
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
        >
          Sonraki
        </button>
      </div>
    </nav>
  );
}
