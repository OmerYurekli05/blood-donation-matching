import React from "react";
import { useTranslation } from "react-i18next";
import { Navigate, Outlet, useLocation, Link } from "react-router";
import type { Role } from "@bdm/shared";
import { useAuth } from "@/context/AuthContext";

export interface ProtectedRouteProps {
  allowedRoles?: Role[];
  children?: React.ReactNode;
}

export default function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <div
        className="flex min-h-[50vh] items-center justify-center p-6"
        data-testid="protected-loading"
      >
        <p className="text-muted-foreground">{t("protectedRoute.loading")}</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    const next = location.pathname + location.search + location.hash;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-md p-6 text-center" data-testid="protected-forbidden">
        <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-6 text-destructive">
          <h2 className="text-lg font-semibold">{t("protectedRoute.forbidden")}</h2>
          <p className="mt-2 text-sm">{t("protectedRoute.description")}</p>
          <Link
            to="/"
            className="mt-4 inline-block text-sm font-medium underline hover:text-destructive/80"
          >
            {t("protectedRoute.home")}
          </Link>
        </div>
      </div>
    );
  }

  return children ? <>{children}</> : <Outlet />;
}
