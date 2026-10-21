import { Link } from "react-router";

export default function NavBar() {
  return (
    <nav className="bg-primary text-primary-foreground p-4 flex gap-4">
      <Link to="/" className="hover:underline">
        Ana Sayfa
      </Link>
      <Link to="/register" className="hover:underline">
        Bağışçı Kaydı
      </Link>
      <Link to="/requests/new" className="hover:underline">
        Talep Oluştur
      </Link>
    </nav>
  );
}
