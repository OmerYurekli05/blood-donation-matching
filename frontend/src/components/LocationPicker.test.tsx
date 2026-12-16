// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import React, { useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

// Leaflet ve react-leaflet'in Node.js SSR test ortamında (window yokken) mocklanması
vi.mock("leaflet", () => ({
  default: {
    divIcon: vi.fn(() => ({})),
  },
}));

vi.mock("react-leaflet", () => ({
  MapContainer: ({
    children,
    style,
  }: {
    children?: React.ReactNode;
    style?: React.CSSProperties;
  }) => (
    <div data-testid="map-container" style={style}>
      {children}
    </div>
  ),
  TileLayer: () => <div data-testid="tile-layer" />,
  ZoomControl: () => null,
  Marker: ({ children, position }: { children?: React.ReactNode; position?: unknown }) => (
    <div data-testid="marker" data-position={JSON.stringify(position)}>
      {children}
    </div>
  ),
  Popup: ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="popup">{children}</div>
  ),
  Circle: () => <div data-testid="circle" />,
  useMap: () => ({
    flyTo: vi.fn(),
    getZoom: vi.fn(() => 13),
    invalidateSize: vi.fn(),
  }),
  useMapEvents: vi.fn(),
}));

import LocationPicker from "./LocationPicker";
import {
  type Coordinates,
  DEFAULT_ADANA_CENTER,
  LOW_ACCURACY_THRESHOLD_METERS,
  PRESET_LOCATIONS,
} from "./location-constants";

const originalGeolocation = Object.getOwnPropertyDescriptor(navigator, "geolocation");

function mockGeolocation(accuracy: number, latitude = 37.0017, longitude = 35.3289) {
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: {
      getCurrentPosition: vi.fn((success: PositionCallback) => {
        success({
          coords: { latitude, longitude, accuracy },
        } as GeolocationPosition);
      }),
    },
  });
}

function ControlledLocationPicker({ onChange }: { onChange: (coords: Coordinates) => void }) {
  const [coords, setCoords] = useState<Coordinates | null>(null);
  return (
    <LocationPicker
      value={coords}
      onChange={(next) => {
        setCoords(next);
        onChange(next);
      }}
    />
  );
}

describe("H1: LocationPicker Konum Seçme Bileşeni (LocationPicker.test.tsx)", () => {
  afterEach(() => {
    cleanup();
    if (originalGeolocation) {
      Object.defineProperty(navigator, "geolocation", originalGeolocation);
    } else {
      Reflect.deleteProperty(navigator, "geolocation");
    }
  });

  it("Adana merkez varsayılan koordinatları [36.9914, 35.3308] olarak tanımlıdır", () => {
    expect(DEFAULT_ADANA_CENTER).toEqual([36.9914, 35.3308]);
  });

  it("ön tanımlı referans konumları (Balcalı, Şehir Hastanesi vb.) eksiksiz içerir", () => {
    expect(PRESET_LOCATIONS.length).toBeGreaterThanOrEqual(4);
    const names = PRESET_LOCATIONS.map((p) => p.name);
    expect(names).toContain("Adana Merkez (Seyhan)");
    expect(names).toContain("Çukurova Balcalı Hastanesi");
    expect(names).toContain("Adana Şehir Hastanesi (Yüreğir)");
    expect(names).toContain("Seyhan Devlet Hastanesi");

    // Balcalı koordinat kontrolü
    const balcali = PRESET_LOCATIONS.find((p) => p.name.includes("Balcalı"));
    expect(balcali?.coords.latitude).toBeCloseTo(37.0602, 3);
    expect(balcali?.coords.longitude).toBeCloseTo(35.3597, 3);
  });

  it("başlık, yardımcı metin ve eylem butonlarını doğru şekilde render eder", () => {
    const html = renderToStaticMarkup(
      <LocationPicker
        label="Acil Talep Konumu"
        helperText="Harita üzerinden hastane konumunu işaretleyin"
      />,
    );

    expect(html).toContain("Acil Talep Konumu");
    expect(html).toContain("Harita üzerinden hastane konumunu işaretleyin");
    expect(html).toContain("Konumumu Bul");
    expect(html).toContain("Enlem (Latitude)");
    expect(html).toContain("Boylam (Longitude)");
    expect(html).toContain("Çukurova Balcalı Hastanesi");
  });

  it("seçili konum verildiğinde enlem ve boylam girdi kutularına yansıtır", () => {
    const selectedCoords = { latitude: 37.0602, longitude: 35.3597 };
    const html = renderToStaticMarkup(<LocationPicker value={selectedCoords} />);

    expect(html).toContain("37.060200");
    expect(html).toContain("35.359700");
    expect(html).toContain("Sıfırla");
  });

  it("disabled modunda eylem butonları ve girdiler devre dışı kalır", () => {
    const html = renderToStaticMarkup(<LocationPicker disabled={true} showPresets={false} />);

    expect(html).toContain("disabled");
    // Hızlı konum butonları showPresets=false iken render edilmemeli
    expect(html).not.toContain("Çukurova Balcalı Hastanesi");
  });

  it("konum doğruluğu eşikten büyükse yaklaşık konum uyarısı gösterir, küçükse göstermez", () => {
    expect(LOW_ACCURACY_THRESHOLD_METERS).toBe(1_000);
    const onChange = vi.fn();

    mockGeolocation(5_000);
    render(<ControlledLocationPicker onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Konumumu Bul" }));

    expect(onChange).toHaveBeenCalledWith({ latitude: 37.0017, longitude: 35.3289 });
    expect(screen.getByRole("alert").textContent).toContain(
      "Bulunan konum yaklaşık (± 5 km). Lütfen haritada işareti doğru yere taşıyın.",
    );

    // Temizlenince uyarı kalkar
    fireEvent.click(screen.getByRole("button", { name: "Sıfırla" }));
    expect(screen.queryByRole("alert")).toBeNull();

    // Tekrar düşük doğrulukta uyarı görünür, yeni nokta seçilince kalkar
    fireEvent.click(screen.getByRole("button", { name: "Konumumu Bul" }));
    expect(screen.getByRole("alert")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Çukurova Balcalı Hastanesi" }));
    expect(screen.queryByRole("alert")).toBeNull();

    // Yüksek doğrulukta (20 m) konum seçilir ama uyarı görünmez
    onChange.mockClear();
    mockGeolocation(20, 37.01, 35.33);
    fireEvent.click(screen.getByRole("button", { name: "Konumumu Bul" }));

    expect(onChange).toHaveBeenCalledWith({ latitude: 37.01, longitude: 35.33 });
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
