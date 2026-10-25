import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { buildCreateRequestInput } from "./createRequestUtils";
import CreateRequest from "./CreateRequest";

// Leaflet window gerektirdiği için LocationPicker bileşenini taklit et.
vi.mock("@/components/LocationPicker", () => ({
  default: () => <div data-testid="location-picker" />,
}));

function renderPage(): string {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <CreateRequest />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

// ---------------------------------------------------------------------------
// Sayfa render testleri
// ---------------------------------------------------------------------------
describe("CreateRequest sayfası render testleri", () => {
  it("başlık ve açıklama metnini gösterir", () => {
    const html = renderPage();
    expect(html).toContain("Acil Kan Talebi Oluştur");
    expect(html).toContain("en yakın uyumlu bağışçıları bulun");
  });

  it("form alanlarının etiketleri HTML'de bulunur", () => {
    const html = renderPage();
    expect(html).toContain("Hasta Kan Grubu");
    expect(html).toContain("Gereken Ünite");
    expect(html).toContain("Hastane Adı");
    expect(html).toContain("Aciliyet");
    // LocationPicker mock olduğu için label prop'u render edilmez;
    // bileşenin varlığı "LocationPicker mock bileşeni render edilir" testinde kontrol edilir.
  });

  it("8 kan grubu seçeneğinin tamamı HTML'de bulunur", () => {
    const html = renderPage();
    expect(html).toContain("A Rh+");
    expect(html).toContain("A Rh−");
    expect(html).toContain("B Rh+");
    expect(html).toContain("B Rh−");
    expect(html).toContain("AB Rh+");
    expect(html).toContain("AB Rh−");
    expect(html).toContain("0 Rh+");
    expect(html).toContain("0 Rh−");
  });

  it("3 aciliyet seçeneği HTML'de bulunur", () => {
    const html = renderPage();
    expect(html).toContain("Kritik");
    expect(html).toContain("Yüksek");
    expect(html).toContain("Normal");
  });

  it('"Talep Oluştur" gönder düğmesi HTML\'de bulunur', () => {
    const html = renderPage();
    expect(html).toContain("Talep Oluştur");
  });

  it("LocationPicker mock bileşeni render edilir", () => {
    const html = renderPage();
    expect(html).toContain("location-picker");
  });
});

// ---------------------------------------------------------------------------
// buildCreateRequestInput saf fonksiyon testleri
// ---------------------------------------------------------------------------
describe("buildCreateRequestInput – form verisi hazırlama", () => {
  const validBase = {
    patientBloodType: "A_POS" as const,
    unitsNeeded: "2",
    hospitalName: "Balcalı Hastanesi",
    urgency: "critical" as const,
    location: { latitude: 37.0602, longitude: 35.3597 },
  };

  it("geçerli verilerle başarılı sonuç döner", () => {
    const result = buildCreateRequestInput(validBase);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.unitsNeeded).toBe(2);
      expect(result.data.patientBloodType).toBe("A_POS");
      expect(result.data.hospitalName).toBe("Balcalı Hastanesi");
      expect(result.data.urgency).toBe("critical");
      expect(result.data.latitude).toBe(37.0602);
      expect(result.data.longitude).toBe(35.3597);
    }
  });

  it("ünite metni sayıya doğru çevrilir", () => {
    const result = buildCreateRequestInput({ ...validBase, unitsNeeded: "5" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.unitsNeeded).toBe(5);
      expect(typeof result.data.unitsNeeded).toBe("number");
    }
  });

  it("konum seçilmediğinde Türkçe hata mesajı döner", () => {
    const result = buildCreateRequestInput({ ...validBase, location: null });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("haritadan");
    }
  });

  it("ünite 0 girildiğinde şemanın Türkçe hatası döner", () => {
    const result = buildCreateRequestInput({ ...validBase, unitsNeeded: "0" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("1");
    }
  });

  it("ünite 11 girildiğinde şemanın Türkçe hatası döner", () => {
    const result = buildCreateRequestInput({ ...validBase, unitsNeeded: "11" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("10");
    }
  });

  it("hastane adı 1 karakter olduğunda şemanın Türkçe hatası döner", () => {
    const result = buildCreateRequestInput({
      ...validBase,
      hospitalName: "X",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("2");
    }
  });
});
