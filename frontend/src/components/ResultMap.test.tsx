// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import React, { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { apiClient } from "@/api/client";
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

const { mapSpies } = vi.hoisted(() => ({
  mapSpies: {
    setView: vi.fn(),
    fitBounds: vi.fn(),
    invalidateSize: vi.fn(),
  },
}));

vi.mock("@/api/client", () => ({ apiClient: { get: vi.fn() } }));

// Leaflet ve react-leaflet mock'ları
vi.mock("leaflet", () => ({
  default: {
    divIcon: vi.fn((options: { html?: string }) => options),
    latLngBounds: vi.fn(() => ({})),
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
  Polyline: ({
    children,
    positions,
    pathOptions,
  }: {
    children?: React.ReactNode;
    positions: unknown;
    pathOptions: { dashArray?: string };
  }) => (
    <div
      data-testid="polyline"
      data-positions={JSON.stringify(positions)}
      data-dash={pathOptions.dashArray}
    >
      {children}
    </div>
  ),

  Marker: ({
    children,
    position,
    icon,
  }: {
    children?: React.ReactNode;
    position?: unknown;
    icon?: unknown;
  }) => (
    <div
      data-testid="marker"
      data-position={JSON.stringify(position)}
      data-has-icon={String(Boolean(icon))}
    >
      {children}
    </div>
  ),

  Popup: ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="popup">{children}</div>
  ),
  Circle: ({ center, radius }: { center?: unknown; radius?: number; pathOptions?: unknown }) => (
    <div data-testid="circle" data-center={JSON.stringify(center)} data-radius={String(radius)} />
  ),

  useMap: () => ({
    setView: mapSpies.setView,
    fitBounds: mapSpies.fitBounds,
    invalidateSize: mapSpies.invalidateSize,
  }),
}));

import ResultMapComponent, {
  type ResultMapMatch,
  type ResultMapRequest,
  type ResultMapProps,
} from "./ResultMap";

function ResultMap(props: ResultMapProps & { client?: QueryClient }) {
  const { client = new QueryClient(), ...mapProps } = props;
  return (
    <QueryClientProvider client={client}>
      <ResultMapComponent {...mapProps} />
    </QueryClientProvider>
  );
}

describe("H2: ResultMap Sonuç Haritası Bileşeni (ResultMap.test.tsx)", () => {
  const mockRequest: ResultMapRequest = {
    id: "request-1",
    latitude: 37.0602,
    longitude: 35.3597,
    hospitalName: "Çukurova Balcalı Hastanesi",
    patientBloodType: "A_POS",
    unitsNeeded: 2,
    urgency: "critical",
    searchRadiusKm: 10,
  };

  const mockMatches: ResultMapMatch[] = [
    {
      id: "match-1",
      status: "accepted",
      rank: 1,
      distanceKm: 1.2,
      roadDistanceKm: 1.8,
      roadDurationMin: 4,
      distanceSource: "osrm",
      donor: {
        id: "donor-1",
        name: "Ahmet Yılmaz",
        bloodType: "A_POS",
        latitude: 37.055,
        longitude: 35.362,
      },
    },
    {
      id: "match-2",
      status: "pending",
      rank: 2,
      distanceKm: 4.5,
      roadDistanceKm: null,
      roadDurationMin: null,
      distanceSource: "haversine",
      donor: {
        id: "donor-2",
        name: "Ayşe Kaya",
        bloodType: "O_NEG",
        latitude: 37.04,
        longitude: 35.37,
      },
    },
  ];

  it("başlık, lejant ve yarıçap dairesini doğru şekilde render eder", () => {
    const html = renderToStaticMarkup(<ResultMap request={mockRequest} matches={mockMatches} />);

    expect(html).toContain("Eşleştirme Sonuç Haritası");
    expect(html).toContain("Talep (Çukurova Balcalı Hastanesi)");
    expect(html).toContain("Bağışçılar (2)");
    expect(html).toContain("Yarıçap (10 km)");
    // 10 km = 10000 metre daire yarıçapı
    expect(html).toContain('data-radius="10000"');
  });

  it("talep ve bağışçı bilgilerini popup içeriklerinde gösterir", () => {
    const html = renderToStaticMarkup(<ResultMap request={mockRequest} matches={mockMatches} />);

    // Talep popup bilgisi
    expect(html).toContain("Çukurova Balcalı Hastanesi");
    expect(html).toContain("2 ünite");
    expect(html).toContain("Kritik");

    // Bağışçı 1 (OSRM yol mesafeli)
    expect(html).toContain("#1 Ahmet Yılmaz");
    expect(html).toContain("1,8 km");
    expect(html).toContain("~4 dk");

    // Bağışçı 2 (Kuş uçuşu)
    expect(html).toContain("#2 Ayşe Kaya");
    expect(html).toContain("4,5 km");
  });

  it("eşleşen bağışçı olmadığında da haritayı ve yarıçapı hatasız render eder", () => {
    const html = renderToStaticMarkup(<ResultMap request={mockRequest} matches={[]} />);

    expect(html).toContain("Eşleştirme Sonuç Haritası");
    expect(html).toContain("Bağışçılar (0)");
    expect(html).toContain('data-radius="10000"');
  });

  it("H4: bağışçı pinleri sıra numarası ve durumuna göre renklendirilir", async () => {
    const L = (await import("leaflet")).default;

    vi.mocked(L.divIcon).mockClear();

    renderToStaticMarkup(<ResultMap request={mockRequest} matches={mockMatches} />);

    const icons = vi.mocked(L.divIcon).mock.calls.map(([options]) => String(options?.html ?? ""));

    expect(icons).toEqual(
      expect.arrayContaining([
        expect.stringContaining('fill="#DC2626">H</text>'),
        expect.stringContaining('fill="#16A34A">1</text>'),
        expect.stringContaining('fill="#2563EB">2</text>'),
      ]),
    );
  });

  it("H4: aynı talep yenilendiğinde fitBounds tekrar çağrılmaz", async () => {
    const container = document.createElement("div");
    const root = createRoot(container);

    mapSpies.fitBounds.mockClear();

    const client = new QueryClient();
    vi.mocked(apiClient.get).mockResolvedValue({ data: { route: null } });
    try {
      await act(async () => {
        root.render(<ResultMap request={mockRequest} matches={mockMatches} client={client} />);
      });

      expect(mapSpies.fitBounds).toHaveBeenCalledTimes(1);

      await act(async () => {
        root.render(
          <ResultMap request={{ ...mockRequest }} matches={[...mockMatches]} client={client} />,
        );
      });

      expect(mapSpies.fitBounds).toHaveBeenCalledTimes(1);
    } finally {
      await act(async () => {
        root.unmount();
      });
    }
  });

  it.each([true, false])(
    "H5: kabul edilen eşleşmeye rota veya kesikli çizgi ekler (%s)",
    async (hasRoute) => {
      const coordinates = [
        [37.055, 35.362],
        [37.058, 35.361],
        [37.0602, 35.3597],
      ];
      vi.mocked(apiClient.get)
        .mockClear()
        .mockResolvedValue({
          data: { route: hasRoute ? { coordinates, distanceKm: 1.8, durationMin: 4 } : null },
        });
      const client = new QueryClient();
      const container = document.createElement("div");
      const root = createRoot(container);
      try {
        await act(async () => {
          root.render(<ResultMap request={mockRequest} matches={mockMatches} client={client} />);
        });
        await act(async () => {
          await vi.waitFor(() => expect(client.isFetching()).toBe(0));
          await new Promise((resolve) => setTimeout(resolve, 0));
        });
        expect(apiClient.get).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledWith("/requests/request-1/matches/match-1/route", {
          signal: expect.any(AbortSignal),
        });
        const lines = container.querySelectorAll('[data-testid="polyline"]');
        expect(lines).toHaveLength(1);
        expect(lines[0].getAttribute("data-positions")).toBe(
          JSON.stringify(hasRoute ? coordinates : [coordinates[0], coordinates[2]]),
        );
        expect(lines[0].hasAttribute("data-dash")).toBe(!hasRoute);
        expect(lines[0].textContent).toBe(hasRoute ? "1,8 km · 4 dk" : "Yol rotası alınamadı");
      } finally {
        await act(async () => root.unmount());
        client.clear();
      }
    },
  );
});
