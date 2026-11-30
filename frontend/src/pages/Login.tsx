import { Droplet, Heart } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { loginSchema } from "@bdm/shared";
import { useAuth } from "@/context/AuthContext";
import {
  getApiErrorInfo,
  getZodErrorInfo,
  resolveTranslatableError,
  type TranslatableError,
} from "@/api/errors";
import { getSafeRedirectPath } from "./loginUtils";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

export default function Login() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const next = searchParams.get("next");
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [validationError, setValidationError] = useState<TranslatableError | null>(null);
  const [apiError, setApiError] = useState<TranslatableError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      const destination = getSafeRedirectPath(next, user.role);
      void navigate(destination, { replace: true });
    }
  }, [isAuthenticated, user, next, navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(null);
    setApiError(null);

    const result = loginSchema.safeParse({ email, password });
    if (!result.success) {
      setValidationError(getZodErrorInfo(result.error.issues[0], "Bilgileri kontrol edin."));
      return;
    }

    setIsSubmitting(true);
    try {
      const auth = await login(result.data.email, result.data.password);
      const destination = getSafeRedirectPath(next, auth.user.role);
      void navigate(destination, { replace: true });
    } catch (err) {
      setApiError(getApiErrorInfo(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  const displayedValidationError = resolveTranslatableError(validationError, t);
  const displayedApiError = resolveTranslatableError(apiError, t);

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:py-16">
      <aside className="hidden flex-col justify-center gap-6 rounded-3xl bg-linear-to-br from-primary to-red-950 p-10 text-white lg:flex">
        <div className="relative grid size-16 place-items-center" aria-hidden="true">
          <Droplet className="size-16 fill-current" strokeWidth={1.5} />
          <Heart className="absolute mt-3 size-5 fill-primary text-primary" />
        </div>
        <p className="text-4xl font-bold tracking-tight">{t("home.title")}</p>
        <p className="max-w-sm text-lg leading-relaxed text-red-100">{t("home.subtitle")}</p>
      </aside>
      <div className="ui-panel mx-auto w-full max-w-md space-y-6 p-5 sm:p-8 lg:max-w-none">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t("nav.login")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("login.description")}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="email" className="block text-sm font-medium">
                {t("login.email")}
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="ui-field w-full"
                placeholder={t("login.emailPlaceholder")}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="block text-sm font-medium">
                {t("login.password")}
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="ui-field w-full"
                placeholder={t("login.passwordPlaceholder")}
              />
            </div>
          </div>

          {displayedValidationError && (
            <p role="alert" className="ui-error">
              {displayedValidationError}
            </p>
          )}

          {displayedApiError && (
            <p role="alert" className="ui-error">
              {displayedApiError}
            </p>
          )}

          <button type="submit" disabled={isSubmitting} className="ui-primary w-full text-base">
            {isSubmitting ? t("login.submitting") : t("nav.login")}
          </button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          {t("login.noAccount")}{" "}
          <Link
            to="/register"
            className="font-semibold text-primary hover:underline underline-offset-4"
          >
            {t("login.registerLink")}
          </Link>
        </p>
      </div>
    </div>
  );
}
