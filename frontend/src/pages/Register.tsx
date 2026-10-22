import { useState } from "react";
import LocationPicker, { type Coordinates } from "@/components/LocationPicker";

export default function Register() {
  const [selectedLocation, setSelectedLocation] = useState<Coordinates | null>(null);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Gönüllü Bağışçı Kaydı</h1>
        <p className="text-muted-foreground mt-1">
          Acil kan ihtiyaçlarında size en hızlı şekilde ulaşabilmemiz için konumunuzu belirleyin.
        </p>
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
        <LocationPicker
          value={selectedLocation}
          onChange={setSelectedLocation}
          label="Bağışçı Konumu"
          helperText="İkamet ettiğiniz veya düzenli bulunduğunuz konumu haritadan seçin."
          pinColor="#2563eb"
        />

        {selectedLocation && (
          <div className="mt-4 p-3 bg-muted/50 rounded-lg text-sm flex items-center justify-between">
            <span className="text-muted-foreground">Seçilen Koordinatlar:</span>
            <span className="font-mono font-medium text-foreground">
              {selectedLocation.latitude.toFixed(6)}, {selectedLocation.longitude.toFixed(6)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
