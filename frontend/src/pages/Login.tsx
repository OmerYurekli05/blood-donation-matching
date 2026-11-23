import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { loginSchema } from "@bdm/shared";
import { useAuth } from "@/context/AuthContext";
import { getApiErrorMessage } from "@/api/errors";
import { getSafeRedirectPath } from "./loginUtils";
import { useEffect } from "react";

export default function Login() {
  const [searchParams] = useSearchParams();
  const next = searchParams.get("next");
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [validationError, setValidationError] = useState("");
  const [apiError, setApiError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      const destination = getSafeRedirectPath(next, user.role);
      void navigate(destination, { replace: true });
    }
  }, [isAuthenticated, user, next, navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError("");
    setApiError("");

    const result = loginSchema.safeParse({ email, password });
    if (!result.success) {
      setValidationError(result.error.issues[0]?.message ?? "Bilgileri kontrol edin.");
      return;
    }

    setIsSubmitting(true);
    try {
      const auth = await login(result.data.email, result.data.password);
      const destination = getSafeRedirectPath(next, auth.user.role);
      void navigate(destination, { replace: true });
    } catch (err) {
      setApiError(getApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Giriş Yap</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Hesabınıza erişmek için bilgilerinizi girin.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="email" className="block text-sm font-medium">
              E-posta *
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full rounded-lg border border-input bg-background p-3 min-h-[44px] text-base"
              placeholder="ornek@email.com"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="block text-sm font-medium">
              Şifre *
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full rounded-lg border border-input bg-background p-3 min-h-[44px] text-base"
              placeholder="Şifreniz"
            />
          </div>
        </div>

        {validationError && (
          <p role="alert" className="text-sm text-red-600">
            {validationError}
          </p>
        )}

        {apiError && (
          <p role="alert" className="text-sm text-red-600">
            {apiError}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50 min-h-[44px] text-base"
        >
          {isSubmitting ? "Giriş yapılıyor..." : "Giriş Yap"}
        </button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Hesabınız yok mu?{" "}
        <Link to="/register" className="font-semibold text-blue-600 hover:underline">
          Bağışçı olarak kaydolun
        </Link>
      </p>
    </div>
  );
}
