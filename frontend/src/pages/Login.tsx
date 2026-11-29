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
    <div className="mx-auto max-w-md space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t("nav.login")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("login.description")}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm"
      >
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
              className="w-full rounded-lg border border-input bg-background p-3 min-h-[44px] text-base"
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
              className="w-full rounded-lg border border-input bg-background p-3 min-h-[44px] text-base"
              placeholder={t("login.passwordPlaceholder")}
            />
          </div>
        </div>

        {displayedValidationError && (
          <p role="alert" className="text-sm text-red-600">
            {displayedValidationError}
          </p>
        )}

        {displayedApiError && (
          <p role="alert" className="text-sm text-red-600">
            {displayedApiError}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50 min-h-[44px] text-base"
        >
          {isSubmitting ? t("login.submitting") : t("nav.login")}
        </button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        {t("login.noAccount")}{" "}
        <Link to="/register" className="font-semibold text-blue-600 hover:underline">
          {t("login.registerAsDonor")}
        </Link>
      </p>
    </div>
  );
}
