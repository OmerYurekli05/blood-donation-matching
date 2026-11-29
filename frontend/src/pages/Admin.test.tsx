// @vitest-environment jsdom

import { cleanup, render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminRequestDto, AdminStatsDto, AdminUserDto, PaginatedResponse } from "@bdm/shared";
import Admin from "./Admin";
import { apiClient } from "@/api/client";
import BarChart from "@/components/admin/BarChart";
import { formatKm, formatPercent } from "@/components/admin/format";
import { getSafeRedirectPath, isPathAllowedForRole } from "./loginUtils";

vi.mock("@/api/client", () => ({
  apiClient: { get: vi.fn(), delete: vi.fn() },
}));

const stats: AdminStatsDto = {
  usersByRole: { donor: 20, requester: 1, admin: 1 },
  donorsByBloodType: {
    A_POS: 4,
    A_NEG: 2,
    B_POS: 2,
    B_NEG: 2,
    AB_POS: 2,
    AB_NEG: 2,
    O_POS: 4,
    O_NEG: 2,
  },
  availableDonors: 18,
  requestsByStatus: { open: 3, fulfilled: 1, cancelled: 0, expired: 2 },
  matchesByStatus: { pending: 6, notified: 9, accepted: 2, declined: 1, expired: 4, donated: 1 },
  acceptanceRate: 0.25,
  emailSuccessRate: 0.75,
  averageMatchDistanceKm: 6.4,
};

const user: AdminUserDto = {
  id: "user-1",
  name: "Ayşe Yılmaz",
  email: "ayse@example.com",
  phone: null,
  role: "donor",
  createdAt: "2026-11-20T10:00:00.000Z",
  donor: { bloodType: "O_NEG", isAvailable: true },
};

const request: AdminRequestDto = {
  id: "request-1",
  patientBloodType: "A_POS",
  unitsNeeded: 2,
  hospitalName: "Balcalı Hastanesi",
  latitude: 37,
  longitude: 35.3,
  urgency: "critical",
  status: "open",
  searchRadiusKm: 10,
  matchCount: 6,
  createdAt: "2026-11-20T10:00:00.000Z",
  expiresAt: "2026-11-22T10:00:00.000Z",
  requester: { id: "requester-1", name: "Demo Talep Eden", email: "demo@example.com" },
};

const page = <T,>(items: T[]): PaginatedResponse<T> => ({
  items,
  total: items.length,
  page: 1,
  pages: 1,
});

// Her uç için sahte yanıt: GET adresine göre seçilir.
const responses: Record<string, unknown> = {
  "/admin/stats": stats,
  "/admin/users": page([user]),
  "/admin/requests": page([request]),
};

function renderAdmin(initialPath = "/admin") {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Admin />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.mocked(apiClient.get).mockImplementation(async (url: string) => ({ data: responses[url] }));
  vi.mocked(apiClient.delete).mockResolvedValue({ data: undefined });
});

afterEach(() => {
  cleanup(); // Bir önceki testin çizdiği ekran sonraki teste taşmasın
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe("F11: Yönetim paneli", () => {
  it("varsayılan olarak Özet sekmesini istatistik kartları ve grafiklerle açar", async () => {
    renderAdmin();

    expect(await screen.findByText("Toplam bağışçı")).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Özet" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText("%25")).toBeTruthy(); // kabul oranı
    expect(screen.getByText("%75")).toBeTruthy(); // e-posta başarısı
    expect(screen.getByText("Kan grubuna göre bağışçı")).toBeTruthy();
    expect(screen.getByText("Duruma göre talep")).toBeTruthy();
    expect(apiClient.get).toHaveBeenCalledWith("/admin/stats");
  });

  it("Kullanıcılar sekmesinde tabloyu çizer; rol süzgeci isteğe eklenir ve 1. sayfaya döner", async () => {
    renderAdmin();
    fireEvent.click(screen.getByRole("tab", { name: "Kullanıcılar" }));

    const row = (await screen.findByText("Ayşe Yılmaz")).closest("tr")!;
    expect(within(row).getByText("ayse@example.com")).toBeTruthy();
    expect(within(row).getByText("Bağışçı")).toBeTruthy();
    expect(within(row).getByText("0 Rh−")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Rol:"), { target: { value: "admin" } });
    await waitFor(() =>
      expect(apiClient.get).toHaveBeenCalledWith("/admin/users", {
        params: { role: "admin", page: 1 },
      }),
    );
  });

  it("adresteki ?tab=requests ile Talepler sekmesi açılır ve tablo çizilir", async () => {
    renderAdmin("/admin?tab=requests");

    const row = (await screen.findByText("Balcalı Hastanesi")).closest("tr")!;
    expect(within(row).getByText("Demo Talep Eden")).toBeTruthy();
    expect(within(row).getByText("Kritik")).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Talepler" }).getAttribute("aria-selected")).toBe(
      "true",
    );
  });

  it("Sil onaylanınca DELETE isteği atar", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    renderAdmin("/admin?tab=requests");

    fireEvent.click(await screen.findByRole("button", { name: "Balcalı Hastanesi talebini sil" }));

    await waitFor(() => expect(apiClient.delete).toHaveBeenCalledWith("/admin/requests/request-1"));
  });

  it("Sil onaylanmazsa istek atmaz", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    renderAdmin("/admin?tab=requests");

    fireEvent.click(await screen.findByRole("button", { name: "Balcalı Hastanesi talebini sil" }));

    expect(apiClient.delete).not.toHaveBeenCalled();
  });

  it("istek başarısız olursa sunucunun mesajını gösterir", async () => {
    vi.mocked(apiClient.get).mockRejectedValue(new Error("ağ hatası"));
    renderAdmin();

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Tekrar Dene" })).toBeTruthy();
  });
});

describe("BarChart", () => {
  it("her satırda etiket ve sayıyı yazar; çubuk en büyük değere göre oranlanır", () => {
    const { container } = render(
      <BarChart
        title="Deneme"
        items={[
          { label: "A", value: 4 },
          { label: "B", value: 1 },
        ]}
      />,
    );
    expect(screen.getByText("A")).toBeTruthy();
    expect(screen.getByText("4")).toBeTruthy();

    const bars = container.querySelectorAll<HTMLElement>("[aria-hidden] > span");
    expect([...bars].map((bar) => bar.style.width)).toEqual(["100%", "25%"]);
  });

  it("bütün değerler 0 ise çubuklar boş kalır (0'a bölme yok)", () => {
    const { container } = render(<BarChart title="Boş" items={[{ label: "A", value: 0 }]} />);
    const bar = container.querySelector<HTMLElement>("[aria-hidden] > span")!;
    expect(bar.style.width).toBe("0%");
  });
});

describe("Biçimlendirme ve yönlendirme", () => {
  it("oran ve mesafeyi Türkçe biçimde, veri yoksa tire ile gösterir", () => {
    expect(formatPercent(0.75)).toBe("%75");
    expect(formatPercent(null)).toBe("—");
    expect(formatKm(6.4)).toBe("6,4 km");
    expect(formatKm(null)).toBe("—");
  });

  it("admin girişte panele yönlenir; /admin yalnızca admin içindir", () => {
    expect(getSafeRedirectPath(null, "admin")).toBe("/admin");
    expect(isPathAllowedForRole("/admin", "admin")).toBe(true);
    expect(isPathAllowedForRole("/admin", "requester")).toBe(false);
    expect(getSafeRedirectPath("/admin", "donor")).toBe("/donor");
  });
});
