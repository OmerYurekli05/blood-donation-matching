import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router";
import { Droplet, Menu, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";

export default function NavBar() {
  const { t } = useTranslation();
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  function handleLogout() {
    logout();
    setMenuOpen(false);
    void navigate("/login");
  }

  function toggleMenu() {
    setMenuOpen((prev) => !prev);
  }

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        toggleRef.current &&
        !toggleRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  // Close on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && menuOpen) {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const showRequestLink = !isAuthenticated || user?.role === "requester";
  const showAdminLink = user?.role === "admin";
  const showDonorLink = isAuthenticated && user?.role === "donor";
  const showMyRequestsLink = isAuthenticated && user?.role === "requester";

  return (
    <nav className="site-nav relative z-50 border-b border-border bg-card text-foreground shadow-xs">
      <div className="mx-auto flex min-h-18 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
        {/* Logo / Ana Sayfa */}
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2 rounded-lg font-bold tracking-tight text-primary sm:gap-3"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent">
            <Droplet className="size-5 fill-current" aria-hidden="true" />
          </span>
          <span className="min-w-0 text-sm leading-tight sm:text-base">{t("nav.brand")}</span>
        </Link>

        {/* Desktop nav links */}
        <div className="hidden shrink-0 items-center gap-1 lg:flex">
          {showDonorLink && (
            <Link
              to="/donor"
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold hover:bg-accent hover:text-primary"
            >
              {t("nav.donorDashboard")}
            </Link>
          )}
          {showMyRequestsLink && (
            <Link
              to="/requests"
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold hover:bg-accent hover:text-primary"
            >
              {t("nav.myRequests")}
            </Link>
          )}
          {showRequestLink && (
            <Link
              to="/requests/new"
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold hover:bg-accent hover:text-primary"
            >
              {t("nav.createRequest")}
            </Link>
          )}
          {showAdminLink && (
            <Link
              to="/admin"
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold hover:bg-accent hover:text-primary"
            >
              {t("nav.adminDashboard")}
            </Link>
          )}
        </div>

        {/* Desktop auth buttons */}
        <div className="hidden min-w-0 items-center gap-2 lg:flex [&_button]:shrink-0">
          {isAuthenticated && user ? (
            <>
              <span className="min-w-0 max-w-40 text-sm leading-tight" title={user.name}>
                <span className="block truncate font-medium">{user.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {t(`enums.role.${user.role}`)}
                </span>
              </span>
              <button type="button" onClick={handleLogout} className="ui-secondary">
                {t("nav.logout")}
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold hover:bg-accent hover:text-primary"
              >
                {t("nav.login")}
              </Link>
              <Link to="/register" className="ui-primary">
                {t("nav.register")}
              </Link>
            </>
          )}
          <LanguageSwitcher />
        </div>

        {/* Mobile hamburger toggle */}
        <button
          ref={toggleRef}
          type="button"
          aria-label={menuOpen ? t("nav.closeMenu") : t("nav.openMenu")}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={toggleMenu}
          className="flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-accent hover:text-primary lg:hidden"
        >
          {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      {/* Mobile dropdown menu */}
      {menuOpen && (
        <div
          id="mobile-menu"
          ref={menuRef}
          role="menu"
          className="absolute inset-x-0 top-full flex max-h-[calc(100dvh-4.5rem)] flex-col overflow-y-auto rounded-b-2xl border-y border-border bg-card shadow-lg lg:hidden [&>*]:shrink-0"
        >
          {showDonorLink && (
            <Link
              to="/donor"
              role="menuitem"
              className="px-5 py-3.5 text-sm font-medium hover:bg-accent hover:text-primary min-h-[44px] flex items-center"
              onClick={() => setMenuOpen(false)}
            >
              {t("nav.donorDashboard")}
            </Link>
          )}
          {showMyRequestsLink && (
            <Link
              to="/requests"
              role="menuitem"
              className="px-5 py-3.5 text-sm font-medium hover:bg-accent hover:text-primary min-h-[44px] flex items-center"
              onClick={() => setMenuOpen(false)}
            >
              {t("nav.myRequests")}
            </Link>
          )}
          {showRequestLink && (
            <Link
              to="/requests/new"
              role="menuitem"
              className="px-5 py-3.5 text-sm font-medium hover:bg-accent hover:text-primary min-h-[44px] flex items-center"
              onClick={() => setMenuOpen(false)}
            >
              {t("nav.createRequest")}
            </Link>
          )}
          {showAdminLink && (
            <Link
              to="/admin"
              role="menuitem"
              className="px-5 py-3.5 text-sm font-medium hover:bg-accent hover:text-primary min-h-[44px] flex items-center"
              onClick={() => setMenuOpen(false)}
            >
              {t("nav.adminDashboard")}
            </Link>
          )}

          {isAuthenticated && user ? (
            <>
              <div className="border-t border-border px-5 py-3 text-sm font-medium wrap-anywhere text-muted-foreground">
                {user.name} ({t(`enums.role.${user.role}`)})
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="px-5 py-3.5 text-left text-sm font-semibold hover:bg-accent hover:text-primary min-h-[44px] border-t border-border"
              >
                {t("nav.logout")}
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                role="menuitem"
                className="px-5 py-3.5 text-sm font-medium hover:bg-accent hover:text-primary min-h-[44px] flex items-center border-t border-border"
                onClick={() => setMenuOpen(false)}
              >
                {t("nav.login")}
              </Link>
              <Link
                to="/register"
                role="menuitem"
                className="px-5 py-3.5 text-sm font-semibold hover:bg-accent hover:text-primary min-h-[44px] flex items-center border-t border-border"
                onClick={() => setMenuOpen(false)}
              >
                {t("nav.register")}
              </Link>
            </>
          )}
          <div className="px-5 py-3 border-t border-border">
            <LanguageSwitcher />
          </div>
        </div>
      )}
    </nav>
  );
}
