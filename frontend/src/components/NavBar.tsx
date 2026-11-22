import { Link, useNavigate } from "react-router";
import { ROLE_LABELS } from "@bdm/shared";
import { useAuth } from "@/context/AuthContext";

export default function NavBar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    void navigate("/login");
  }

  return (
    <nav className="flex items-center justify-between bg-primary p-4 text-primary-foreground">
      <div className="flex items-center gap-4">
        <Link to="/" className="font-bold hover:underline">
          Ana Sayfa
        </Link>
        {(!isAuthenticated || user?.role === "requester") && (
          <Link to="/requests/new" className="hover:underline">
            Talep Oluştur
          </Link>
        )}
      </div>
      <div className="flex items-center gap-4">
        {isAuthenticated && user ? (
          <>
            <span className="text-sm font-medium">
              {user.name} ({ROLE_LABELS[user.role]})
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded bg-primary-foreground/10 px-3 py-1 text-sm font-semibold hover:bg-primary-foreground/20"
            >
              Çıkış Yap
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="hover:underline">
              Giriş Yap
            </Link>
            <Link to="/register" className="hover:underline">
              Bağışçı Kaydı
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
