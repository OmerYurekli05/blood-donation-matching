// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { UserDto } from "@bdm/shared";
import DonorDashboard from "./DonorDashboard";
import { apiClient } from "@/api/client";
import i18n from "@/i18n";

vi.mock("@/components/LocationPicker", () => ({ default: () => null }));
vi.mock("@/components/IncomingRequests", () => ({ default: () => null }));
vi.mock("@/api/client", () => ({ apiClient: { get: vi.fn(), patch: vi.fn(), put: vi.fn() } }));

const user = {
  id: "donor-1",
  name: "Ayşe Yılmaz",
  email: "ayse@example.com",
  phone: "+905551000001",
  role: "donor",
  createdAt: "2026-11-20T10:00:00.000Z",
  donor: {
    bloodType: "O_NEG",
    gender: "female",
    birthDate: "1999-04-12",
    lastDonationDate: null,
    latitude: null,
    longitude: null,
    isAvailable: true,
  },
} as unknown as UserDto;

function renderDashboard() {
  vi.mocked(apiClient.get).mockResolvedValue({ data: { user } });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <DonorDashboard />
    </QueryClientProvider>,
  );
}

afterEach(async () => {
  cleanup();
  vi.clearAllMocks();
  await i18n.changeLanguage("tr");
});

describe("DonorDashboard TR/EN (#129)", () => {
  it("Türkçede profil etiketleri ve tarih Türkçe biçimde görünür", async () => {
    renderDashboard();

    expect(await screen.findByText(/Doğum tarihi: 12 Nisan 1999/)).toBeTruthy();
    expect(screen.getByText(/Cinsiyet: Kadın/)).toBeTruthy();
    expect(screen.getByText(/Son bağış tarihi: Belirtilmemiş/)).toBeTruthy();
    expect(screen.getByText(/Durum: Müsaitim/)).toBeTruthy();
  });

  it("İngilizcede Türkçe metin kalmaz, tarih İngilizce biçimde görünür", async () => {
    await i18n.changeLanguage("en");
    const { container } = renderDashboard();

    expect(await screen.findByText(/Date of birth: April 12, 1999/)).toBeTruthy();
    expect(screen.getByText(/Gender: Female/)).toBeTruthy();
    expect(screen.getByText(/Last donation date: Not specified/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "My Donor Dashboard" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "I'm Not Available" })).toBeTruthy();
    // Kullanıcının adı Türkçe olabilir; arayüz metinlerinden hiçbiri Türkçe kalmamalı.
    expect(container.textContent).not.toMatch(/Doğum|Müsait|Belirtilmemiş|Profilim|Cinsiyet/);
  });
});
