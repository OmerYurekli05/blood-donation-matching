import { useTranslation } from "react-i18next";

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();

  return (
    <div
      role="group"
      aria-label="Dil / Language"
      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-border bg-muted/50 p-1 text-sm"
    >
      <button
        type="button"
        aria-pressed={i18n.language === "tr"}
        onClick={() => void i18n.changeLanguage("tr")}
        className="min-h-9 rounded-lg px-2 font-semibold text-muted-foreground hover:bg-card aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-xs"
      >
        TR
      </button>

      <button
        type="button"
        aria-pressed={i18n.language === "en"}
        onClick={() => void i18n.changeLanguage("en")}
        className="min-h-9 rounded-lg px-2 font-semibold text-muted-foreground hover:bg-card aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-xs"
      >
        EN
      </button>
    </div>
  );
}
