import { Outlet } from "react-router";
import NavBar from "./NavBar";

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />
      <main className="flex-1 overflow-x-hidden">
        <Outlet />
      </main>
      <footer className="border-t border-border bg-card px-4 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-center">
          <a
            href="/privacy"
            className="text-sm text-muted-foreground hover:text-foreground hover:underline"
          >
            Gizlilik
          </a>
        </div>
      </footer>
    </div>
  );
}
