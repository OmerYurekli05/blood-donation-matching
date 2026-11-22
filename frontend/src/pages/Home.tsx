import { Link } from "react-router";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-red-50 p-6">
      <h1 className="text-4xl font-bold text-red-600">Blood Donation Matching</h1>
      <p className="mt-4 text-center text-lg text-gray-700">
        Kan bağışçıları ile ihtiyaç sahiplerini buluşturuyoruz. Kan Bağışına Katıl.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-4">
        <Link to="/register">
          <Button>Kayıt Ol</Button>
        </Link>
        <Link to="/register?role=requester">
          <Button variant="outline">Acil Kan Talebi</Button>
        </Link>
      </div>
    </div>
  );
}
