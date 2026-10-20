import { Button } from "@/components/ui/button";

function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-red-50 p-6">
      <h1 className="text-4xl font-bold text-red-600">
        Blood Donation Matching
      </h1>

      <p className="mt-4 text-center text-lg text-gray-700">
        Kan bağışçıları ile ihtiyaç sahiplerini buluşturuyoruz.
      </p>

      <Button className="mt-6">Kan Bağışına Katıl</Button>
    </main>
  );
}

export default App;