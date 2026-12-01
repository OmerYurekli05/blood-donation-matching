import { useTranslation } from "react-i18next";
import { getApiErrorInfo, resolveTranslatableError } from "@/api/errors";

interface QueryStateProps {
  isPending: boolean;
  error: unknown;
  loadingText: string;
  onRetry: () => void;
}

// Sekmelerin ortak "yükleniyor" ve "hata" görünümü. İkisi de yoksa hiçbir şey çizmez.
export default function QueryState({ isPending, error, loadingText, onRetry }: QueryStateProps) {
  const { t } = useTranslation();
  if (isPending) {
    return <p role="status">{loadingText}</p>;
  }
  if (!error) {
    return null;
  }
  return (
    <div className="space-y-3">
      <p role="alert" className="text-red-600">
        {resolveTranslatableError(getApiErrorInfo(error), t)}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-[44px] rounded-lg bg-blue-600 px-4 py-2.5 text-white hover:bg-blue-700"
      >
        {t("common.retry")}
      </button>
    </div>
  );
}
