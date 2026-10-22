import { useState } from "react";
import LocationPicker, { type Coordinates } from "@/components/LocationPicker";

export default function CreateRequest() {
  const [hospitalLocation, setHospitalLocation] = useState<Coordinates | null>(null);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Acil Kan Talebi Oluştur
        </h1>
        <p className="text-muted-foreground mt-1">
          Hasta için acil kan talebi oluşturun ve en yakın uyumlu bağışçıları bulun.
        </p>
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
        <LocationPicker
          value={hospitalLocation}
          onChange={setHospitalLocation}
          label="Hastane / Talep Konumu"
          helperText="Kanın ulaştırılacağı hastanenin veya kliniğin konumunu haritadan seçin."
          pinColor="#dc2626"
        />

        {hospitalLocation && (
          <div className="mt-4 p-3 bg-muted/50 rounded-lg text-sm flex items-center justify-between">
            <span className="text-muted-foreground">Seçilen Hastane Konumu:</span>
            <span className="font-mono font-medium text-foreground">
              {hospitalLocation.latitude.toFixed(6)}, {hospitalLocation.longitude.toFixed(6)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
