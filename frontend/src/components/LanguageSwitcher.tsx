import { useTranslation } from "react-i18next";

export default function LanguageSwitcher() {
    const { i18n } = useTranslation();

    return (
        <div
            role="group"
            aria-label="Dil / Language"
            className="flex items-center gap-2 text-sm"
        >
            <button
                type="button"
                aria-pressed={i18n.language === "tr"}
                onClick={() => void i18n.changeLanguage("tr")}
                className={i18n.language === "tr" ? "font-bold underline" : "opacity-70"}
            >
                TR
            </button>

            <span aria-hidden="true">|</span>

            <button
                type="button"
                aria-pressed={i18n.language === "en"}
                onClick={() => void i18n.changeLanguage("en")}
                className={i18n.language === "en" ? "font-bold underline" : "opacity-70"}
            >
                EN
            </button>
        </div>
    );
}