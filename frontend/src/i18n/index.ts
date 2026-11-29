import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import tr from "./locales/tr.json";
import en from "./locales/en.json";

const STORAGE_KEY = "bdm.lang";

function getSavedLanguage(): "tr" | "en" {
    try {
        return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "tr";
    } catch {
        return "tr";
    }
}

const initialLanguage = getSavedLanguage();

void i18n.use(initReactI18next).init({
    resources: {
        tr: { translation: tr },
        en: { translation: en },
    },
    lng: initialLanguage,
    fallbackLng: "tr",
    supportedLngs: ["tr", "en"],
    interpolation: {
        escapeValue: false,
    },
    saveMissing: import.meta.env.DEV,
    missingKeyHandler: (_languages, _namespace, key) => {
        console.warn(`Missing translation: ${key}`);
    },
});

if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.lang = initialLanguage;
}

i18n.on("languageChanged", (language) => {
    if (typeof document !== "undefined" && document.documentElement) {
        document.documentElement.lang = language;
    }

    try {
        localStorage.setItem(STORAGE_KEY, language);
    } catch {
        // Dil seçimi tarayıcıya kaydedilemese de uygulama çalışır.
    }
});

export default i18n;