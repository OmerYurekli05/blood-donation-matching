// @vitest-environment jsdom

import { renderToStaticMarkup } from "react-dom/server";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MyRequests from "./MyRequests";
import { apiClient } from "@/api/client";
import type { BloodRequestDto } from "@bdm/shared";

vi.mock("@/api/client", () => ({
  apiClient: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}));

describe("F10: Taleplerim", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  const mockRequest: BloodRequestDto = {
    id: "request-1",
    patientBloodType: "A_POS",
    unitsNeeded: 2,
    hospitalName: "Çukurova Üniversitesi Hastanesi",
    latitude: 37.0,
    longitude: 35.3,
    urgency: "high",
    status: "open",
    searchRadiusKm: 25,
    matchCount: 3,
    createdAt: "2026-11-20T10:00:00.000Z",
    expiresAt: "2026-11-27T10:00:00.000Z",
  };

  it("talepler yüklenirken bilgilendirme mesajını gösterir", () => {
    vi.mocked(apiClient.get).mockReturnValue(new Promise(() => {}));

    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });

    const html = renderToStaticMarkup(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <MyRequests />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(html).toContain("Talepleriniz yükleniyor...");
  });
  it("talep bilgilerini listede gösterir", () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });

    queryClient.setQueryData(["my-requests"], [mockRequest]);

    const html = renderToStaticMarkup(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <MyRequests />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(html).toContain("Çukurova Üniversitesi Hastanesi");
    expect(html).toContain("Kan Grubu:");
    expect(html).toContain("Ünite:");
    expect(html).toContain("Eşleşen Bağışçı:");
    expect(html).toContain("Talep Detayını Gör");
    expect(html).toContain('href="/requests/request-1"');
    expect(html).toContain("Karşılandı olarak kapat");
    expect(html).toContain("İptal et");
  });

  it("iptal butonuna basıldığında API'ye cancelled gönderir", async () => {
    vi.mocked(apiClient.patch).mockResolvedValue({});

    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });

    queryClient.setQueryData(["my-requests"], [mockRequest]);

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <MyRequests />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "İptal et" }));

    await waitFor(() => {
      expect(apiClient.patch).toHaveBeenCalledWith("/requests/request-1/status", {
        status: "cancelled",
      });
    });
  });
});
