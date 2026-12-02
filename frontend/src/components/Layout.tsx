import { Outlet } from "react-router";
import { useTranslation } from "react-i18next";
import NavBar from "./NavBar";

export default function Layout() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-dvh flex-col">
      <NavBar />
      <main className="isolate min-w-0 flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-border bg-card px-4 py-5">
        <div className="mx-auto flex max-w-6xl items-center justify-center">
          <a
            href="/privacy"
            className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-muted-foreground underline-offset-4 hover:bg-accent hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            {t("common.privacy")}
          </a>
        </div>
      </footer>
    </div>
  );
}
