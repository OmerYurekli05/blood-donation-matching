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
    <div className="flex flex-col">
      {/* Hero Bölümü */}
      <section className="relative overflow-hidden bg-linear-to-b from-accent to-background px-4 py-8 sm:px-6 sm:py-10">
        <div className="mx-auto grid max-w-6xl items-center gap-6 text-center lg:grid-cols-[1.2fr_1fr] lg:gap-x-10 lg:text-left">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-100/70 px-4 py-1.5 text-xs font-medium text-red-700 shadow-sm sm:text-sm">
              <Droplet className="size-4 fill-primary text-primary" aria-hidden="true" />
              <span>{t("home.badge")}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-foreground">
              <span className="block text-primary">{t("home.title")}</span>
              <span className="mt-3 block text-2xl font-semibold text-foreground sm:text-3xl lg:text-4xl">
                {t("home.subtitle")}
              </span>
            </h1>

            <p className="mt-4 sm:mt-6 text-base sm:text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              {t("home.description")}
            </p>

            {/* Eylem Butonları */}
            <div className="mx-auto mt-6 flex max-w-md flex-col flex-wrap justify-center gap-3 sm:max-w-none sm:flex-row lg:justify-start">
              {(!isAuthenticated || isDonor) && (
                <Link
                  to={isDonor ? "/donor" : "/register"}
                  className="ui-primary px-6 py-3.5 text-base"
                >
                  <Heart className="size-5 fill-white text-white" />
                  <span>{isDonor ? t("home.goToDashboard") : t("home.becomeDonor")}</span>
                </Link>
              )}

              {(!isAuthenticated || isRequester) && (
                <Link
                  to={emergencyRequestPath}
                  className="ui-primary bg-red-950 px-6 py-3.5 text-base text-white hover:bg-red-900"
                >
                  <AlertCircle className="size-5" />
                  <span>{t("home.emergencyRequest")}</span>
                </Link>
              )}

              {isAdmin && (
                <Link to="/admin" className="ui-primary px-6 py-3.5 text-base">
                  <Shield className="size-5" />
                  <span>{t("nav.adminDashboard")}</span>
                </Link>
              )}
            </div>
          </div>

          <div
            aria-hidden="true"
            className="relative hidden min-h-80 items-center justify-center overflow-hidden rounded-3xl border border-primary/10 bg-linear-to-br from-card via-accent to-red-200 lg:flex"
          >
            <div className="absolute size-72 rounded-full border border-primary/15" />
            <div className="grid size-56 place-items-center rounded-full border border-white bg-white/70 text-primary shadow-sm">
              <Droplet className="size-32 fill-primary" strokeWidth={1.5} />
              <Heart className="absolute mt-6 size-10 fill-white text-white" />
            </div>
          </div>

          {/* Öne Çıkan Özellik Rozetleri */}
          <div className="grid gap-3 text-left sm:grid-cols-3 sm:gap-4 lg:col-span-2">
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
      <section className="border-y border-border bg-muted/30 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mx-auto max-w-5xl">
          <div className="mx-auto mb-6 max-w-2xl text-center sm:mb-8">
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
            <Link to="/register" className="ui-primary px-6 py-3">
              <Heart className="size-4 fill-white" />
              <span>{t("home.volunteerDonor")}</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
