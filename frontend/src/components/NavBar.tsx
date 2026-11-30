import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router";
import { Menu, X } from "lucide-react";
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
    <nav className="relative z-50 flex items-center justify-between bg-primary px-4 py-3 text-primary-foreground md:px-6">
      {/* Logo / Ana Sayfa */}
      <Link to="/" className="flex items-center gap-2 font-bold hover:underline shrink-0">
        <span className="text-primary-foreground">🩸</span>
        <span>{t("nav.brand")}</span>
      </Link>

      {/* Desktop nav links */}
      <div className="hidden md:flex items-center gap-5">
        {showDonorLink && (
          <Link to="/donor" className="text-sm hover:underline">
            {t("nav.donorDashboard")}
          </Link>
        )}
        {showMyRequestsLink && (
          <Link to="/requests" className="text-sm hover:underline">
            {t("nav.myRequests")}
          </Link>
        )}
        {showRequestLink && (
          <Link to="/requests/new" className="text-sm hover:underline">
            {t("nav.createRequest")}
          </Link>
        )}
        {showAdminLink && (
          <Link to="/admin" className="text-sm hover:underline">
            {t("nav.adminDashboard")}
          </Link>
        )}
      </div>

      {/* Desktop auth buttons */}
      <div className="hidden md:flex items-center gap-4">
        {isAuthenticated && user ? (
          <>
            <span className="text-sm font-medium truncate max-w-[180px]">
              {user.name} ({t(`enums.role.${user.role}`)})
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded bg-primary-foreground/10 px-3 py-1.5 text-sm font-semibold hover:bg-primary-foreground/20 min-h-[36px]"
            >
              {t("nav.logout")}
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="text-sm hover:underline">
              {t("nav.login")}
            </Link>
            <Link
              to="/register"
              className="rounded bg-primary-foreground/10 px-3 py-1.5 text-sm font-semibold hover:bg-primary-foreground/20"
            >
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
        className="flex md:hidden items-center justify-center rounded p-2 hover:bg-primary-foreground/10 min-h-[44px] min-w-[44px]"
      >
        {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>

      {/* Mobile dropdown menu */}
      {menuOpen && (
        <div
          id="mobile-menu"
          ref={menuRef}
          role="menu"
          className="absolute top-full left-0 right-0 flex flex-col bg-primary shadow-lg border-t border-primary-foreground/10 md:hidden"
        >
          {showDonorLink && (
            <Link
              to="/donor"
              role="menuitem"
              className="px-5 py-3.5 text-sm font-medium hover:bg-primary-foreground/10 min-h-[44px] flex items-center"
              onClick={() => setMenuOpen(false)}
            >
              {t("nav.donorDashboard")}
            </Link>
          )}
          {showMyRequestsLink && (
            <Link
              to="/requests"
              role="menuitem"
              className="px-5 py-3.5 text-sm font-medium hover:bg-primary-foreground/10 min-h-[44px] flex items-center"
              onClick={() => setMenuOpen(false)}
            >
              {t("nav.myRequests")}
            </Link>
          )}
          {showRequestLink && (
            <Link
              to="/requests/new"
              role="menuitem"
              className="px-5 py-3.5 text-sm font-medium hover:bg-primary-foreground/10 min-h-[44px] flex items-center"
              onClick={() => setMenuOpen(false)}
            >
              {t("nav.createRequest")}
            </Link>
          )}
          {showAdminLink && (
            <Link
              to="/admin"
              role="menuitem"
              className="px-5 py-3.5 text-sm font-medium hover:bg-primary-foreground/10 min-h-[44px] flex items-center"
              onClick={() => setMenuOpen(false)}
            >
              {t("nav.adminDashboard")}
            </Link>
          )}

          {isAuthenticated && user ? (
            <>
              <div className="px-5 py-3 text-sm font-medium border-t border-primary-foreground/10 opacity-80">
                {user.name} ({t(`enums.role.${user.role}`)})
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="px-5 py-3.5 text-left text-sm font-semibold hover:bg-primary-foreground/10 min-h-[44px] border-t border-primary-foreground/10"
              >
                {t("nav.logout")}
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                role="menuitem"
                className="px-5 py-3.5 text-sm font-medium hover:bg-primary-foreground/10 min-h-[44px] flex items-center border-t border-primary-foreground/10"
                onClick={() => setMenuOpen(false)}
              >
                {t("nav.login")}
              </Link>
              <Link
                to="/register"
                role="menuitem"
                className="px-5 py-3.5 text-sm font-semibold hover:bg-primary-foreground/10 min-h-[44px] flex items-center border-t border-primary-foreground/10"
                onClick={() => setMenuOpen(false)}
              >
                {t("nav.register")}
              </Link>
            </>
          )}
          <div className="px-5 py-3 border-t border-primary-foreground/10">
            <LanguageSwitcher />
          </div>
        </div>
      )}
    </nav>
  );
}
