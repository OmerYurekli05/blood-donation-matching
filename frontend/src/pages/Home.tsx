import { useContext } from "react";
import { Link } from "react-router";
import {
  Heart,
  AlertCircle,
  UserPlus,
  FileText,
  MapPin,
  Mail,
  Droplet,
  CheckCircle2,
  Clock,
  Shield,
} from "lucide-react";
import { AuthContext } from "@/context/AuthContext";
import { useTranslation } from "react-i18next";

export default function Home() {
  const { t } = useTranslation();
  const auth = useContext(AuthContext);
  const isAuthenticated = auth?.isAuthenticated ?? false;
  const role = auth?.user?.role;
  const isDonor = isAuthenticated && role === "donor";
  const isRequester = isAuthenticated && role === "requester";
  const isAdmin = isAuthenticated && role === "admin";

  const emergencyRequestPath = isAuthenticated ? "/requests/new" : "/register?role=requester";

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Bölümü */}
      <section className="relative overflow-hidden bg-gradient-to-b from-red-50 via-background to-background py-12 sm:py-20 px-4 sm:px-6">
        <div className="mx-auto max-w-5xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-100/70 px-4 py-1.5 text-xs sm:text-sm font-medium text-red-700 shadow-sm mb-6">
            <Droplet className="size-4 fill-red-600 text-red-600 animate-pulse" />
            <span>{t("home.badge")}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-foreground">
            <span className="block text-red-600">{t("home.title")}</span>
            <span className="block mt-2 text-2xl sm:text-4xl md:text-5xl font-bold text-foreground">
              {t("home.subtitle")}
            </span>
          </h1>

          <p className="mt-4 sm:mt-6 text-base sm:text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            {t("home.description")}
          </p>

          {/* Eylem Butonları */}
          <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 max-w-md sm:max-w-none mx-auto">
            {(!isAuthenticated || isDonor) && (
              <Link
                to={isDonor ? "/donor" : "/register"}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3.5 text-base font-semibold text-white shadow-md hover:bg-red-700 active:scale-95 transition-all min-h-[44px]"
              >
                <Heart className="size-5 fill-white text-white" />
                <span>{isDonor ? t("home.goToDashboard") : t("home.becomeDonor")}</span>
              </Link>
            )}

            {(!isAuthenticated || isRequester) && (
              <Link
                to={emergencyRequestPath}
                className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-red-600 bg-background px-6 py-3.5 text-base font-semibold text-red-600 shadow-sm hover:bg-red-50 active:scale-95 transition-all min-h-[44px]"
              >
                <AlertCircle className="size-5" />
                <span>{t("home.emergencyRequest")}</span>
              </Link>
            )}

            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3.5 text-base font-semibold text-white shadow-md hover:bg-red-700 min-h-[44px]"
              >
                <Shield className="size-5" />
                <span>{t("nav.adminDashboard")}</span>
              </Link>
            )}
          </div>

          {/* Öne Çıkan Özellik Rozetleri */}
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 max-w-3xl mx-auto text-left">
            <div className="flex items-center gap-3 rounded-xl border border-border bg-card/60 p-3.5 shadow-xs">
              <div className="rounded-lg bg-red-100 p-2 text-red-600">
                <MapPin className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">{t("home.distanceTitle")}</p>
                <p className="text-xs text-muted-foreground">{t("home.distanceDescription")}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-border bg-card/60 p-3.5 shadow-xs">
              <div className="rounded-lg bg-blue-100 p-2 text-blue-600">
                <Shield className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {t("home.compatibilityTitle")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("home.compatibilityDescription")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-border bg-card/60 p-3.5 shadow-xs">
              <div className="rounded-lg bg-emerald-100 p-2 text-emerald-600">
                <Clock className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {t("home.notificationTitle")}
                </p>
                <p className="text-xs text-muted-foreground">{t("home.notificationDescription")}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* "Nasıl Çalışır?" Bölümü */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-muted/30 border-y border-border">
        <div className="mx-auto max-w-5xl">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              {t("home.howItWorks")}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted-foreground">
              {t("home.howItWorksDescription")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Adım 1 */}
            <div className="relative flex flex-col rounded-2xl border border-border bg-card p-5 shadow-xs transition-shadow hover:shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-600 font-bold text-base">
                  1
                </span>
                <UserPlus className="size-5 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1.5">
                {t("home.step1Title")}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {t("home.step1Description")}
              </p>
            </div>

            {/* Adım 2 */}
            <div className="relative flex flex-col rounded-2xl border border-border bg-card p-5 shadow-xs transition-shadow hover:shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-600 font-bold text-base">
                  2
                </span>
                <FileText className="size-5 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1.5">
                {t("home.step2Title")}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {t("home.step2Description")}
              </p>
            </div>

            {/* Adım 3 */}
            <div className="relative flex flex-col rounded-2xl border border-border bg-card p-5 shadow-xs transition-shadow hover:shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-600 font-bold text-base">
                  3
                </span>
                <MapPin className="size-5 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1.5">
                {t("home.step3Title")}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {t("home.step3Description")}
              </p>
            </div>

            {/* Adım 4 */}
            <div className="relative flex flex-col rounded-2xl border border-border bg-card p-5 shadow-xs transition-shadow hover:shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-600 font-bold text-base">
                  4
                </span>
                <Mail className="size-5 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1.5">
                {t("home.step4Title")}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {t("home.step4Description")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Kan Grubu Uyumluluğu Bilgilendirme Kutusu */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-background">
        <div className="mx-auto max-w-4xl">
          <div className="rounded-2xl border border-red-200 bg-red-50/50 p-6 sm:p-8 shadow-xs">
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-red-600 p-3 text-white shrink-0 mt-0.5">
                <Droplet className="size-6 fill-white" />
              </div>
              <div className="space-y-3">
                <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                  {t("home.bloodCompatibilityTitle")}
                </h2>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  {t("home.bloodCompatibilityDescription")}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="rounded-xl bg-card border border-border p-3.5">
                    <p className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                      <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                      <span>{t("home.oNegative")}</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      <strong>{t("home.universalDonor")}</strong>{" "}
                      {t("home.universalDonorDescription")}
                    </p>
                  </div>

                  <div className="rounded-xl bg-card border border-border p-3.5">
                    <p className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                      <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                      <span>{t("home.abPositive")}</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      <strong>{t("home.universalRecipient")}</strong>{" "}
                      {t("home.universalRecipientDescription")}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground pt-1">{t("home.compatibilityNote")}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Alt Eylem Çağrısı */}
      <section
        className={`mt-auto py-10 px-4 sm:px-6 bg-muted/40 border-t border-border text-center ${isAuthenticated ? "hidden" : ""}`}
      >
        <div className="mx-auto max-w-2xl space-y-4">
          <h3 className="text-xl sm:text-2xl font-bold text-foreground">{t("home.ctaTitle")}</h3>
          <p className="text-sm text-muted-foreground">{t("home.ctaDescription")}</p>
          <div className="pt-2">
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3 font-semibold text-white shadow-sm hover:bg-red-700 min-h-[44px]"
            >
              <Heart className="size-4 fill-white" />
              <span>{t("home.volunteerDonor")}</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
