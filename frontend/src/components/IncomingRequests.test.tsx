// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import axios from "axios";
import type { DonorMatchDto, DonorMatchesResponse } from "@bdm/shared";
import { apiClient } from "@/api/client";
import IncomingRequests from "./IncomingRequests";

vi.mock("@/api/client", () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const futureExpires = new Date(Date.now() + 10 * 60 * 60 * 1000).toISOString();

const notifiedMatch: DonorMatchDto = {
  id: "match-notified",
  status: "notified",
  rank: 1,
  distanceKm: 2.4,
  roadDistanceKm: 3.1,
  notifiedAt: "2026-12-01T14:30:00.000Z",
  request: {
    id: "req-1",
    patientBloodType: "A_POS",
    unitsNeeded: 2,
    hospitalName: "Balcalı Hastanesi",
    latitude: 37.0602,
    longitude: 35.3597,
    urgency: "critical",
    status: "open",
    createdAt: "2026-12-01T14:29:00.000Z",
    expiresAt: futureExpires,
  },
};

const acceptedMatch: DonorMatchDto = {
  id: "match-accepted",
  status: "accepted",
  rank: 2,
  distanceKm: 4.5,
  roadDistanceKm: null,
  notifiedAt: "2026-12-01T12:00:00.000Z",
  request: {
    id: "req-2",
    patientBloodType: "O_NEG",
    unitsNeeded: 1,
    hospitalName: "Adana Şehir Hastanesi",
    latitude: 37.0017,
    longitude: 35.3289,
    urgency: "high",
    status: "open",
    createdAt: "2026-12-01T11:59:00.000Z",
    expiresAt: futureExpires,
  },
};

function renderIncoming(matches: DonorMatchDto[]) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  const payload: DonorMatchesResponse = { matches };
  queryClient.setQueryData(["donor-matches"], payload);
  vi.mocked(apiClient.get).mockResolvedValue({ data: payload });

  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <IncomingRequests />
      </QueryClientProvider>,
    ),
  };
}

describe("F9: Bağışçı Paneli Gelen Talepler (IncomingRequests.test.tsx)", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("gelen talepleri hastane, kan grubu, ünite, aciliyet, mesafe, kalan süre ve durum rozetiyle çizer", () => {
    renderIncoming([notifiedMatch, acceptedMatch]);

    expect(screen.getByText("Balcalı Hastanesi")).toBeTruthy();
    expect(screen.getByText("Adana Şehir Hastanesi")).toBeTruthy();
    expect(screen.getByText("A Rh+")).toBeTruthy();
    expect(screen.getByText("0 Rh−")).toBeTruthy();
    expect(screen.getByText("2 ünite")).toBeTruthy();
    expect(screen.getByText("1 ünite")).toBeTruthy();
    expect(screen.getByText("Kritik")).toBeTruthy();
    expect(screen.getByText("Yüksek")).toBeTruthy();
    expect(screen.getByText("Bildirildi")).toBeTruthy();
    expect(screen.getByText("Kabul etti")).toBeTruthy();
    // Yol mesafesi varsa o (3,1 km), yoksa kuş uçuşu (4,5 km)
    expect(screen.getByText("3,1 km")).toBeTruthy();
    expect(screen.getByText("4,5 km")).toBeTruthy();
    expect(screen.getAllByText(/saat kaldı/).length).toBe(2);
  });

  it("kabul ve ret butonları yalnızca notified kartında görünür ve POST /matches/:id/respond atar", async () => {
    vi.mocked(apiClient.post).mockResolvedValue({
      data: {
        match: { id: "match-notified", status: "accepted", respondedAt: new Date().toISOString() },
        request: notifiedMatch.request,
      },
    });

    renderIncoming([notifiedMatch, acceptedMatch]);

    const acceptButtons = screen.getAllByRole("button", { name: "Bağış yapabilirim" });
    const declineButtons = screen.getAllByRole("button", { name: "Bu sefer yapamam" });
    expect(acceptButtons).toHaveLength(1);
    expect(declineButtons).toHaveLength(1);

    fireEvent.click(acceptButtons[0]);

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith("/matches/match-notified/respond", {
        answer: "accept",
      });
    });

    fireEvent.click(declineButtons[0]);

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith("/matches/match-notified/respond", {
        answer: "decline",
      });
    });
  });

  it("kabul edilmiş talepte buton göstermez ve OpenStreetMap 'Yol tarifi' bağlantısı gösterir", () => {
    renderIncoming([acceptedMatch]);

    expect(screen.queryByRole("button", { name: "Bağış yapabilirim" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Bu sefer yapamam" })).toBeNull();

    const directionsLink = screen.getByRole("link", { name: "Yol tarifi" });
    expect(directionsLink.getAttribute("href")).toBe(
      "https://www.openstreetmap.org/directions?to=37.0017,35.3289",
    );
    expect(directionsLink.getAttribute("target")).toBe("_blank");
  });

  it("boş listede bilgilendirici boş durum metnini gösterir", () => {
    renderIncoming([]);

    expect(
      screen.getByText(
        "Şu an size gelen bir talep yok. Müsaitliğiniz açık olduğu sürece size haber vereceğiz.",
      ),
    ).toBeTruthy();
  });

  it("409 hatasında sunucudan gelen hata mesajını gösterir", async () => {
    const conflictError = new axios.AxiosError(
      "Conflict",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        status: 409,
        statusText: "Conflict",
        headers: {},
        config: {} as never,
        data: {
          error: {
            code: "INVALID_STATUS",
            message: "Bu talep artık geçerli değil.",
          },
        },
      },
    );
    vi.mocked(apiClient.post).mockRejectedValueOnce(conflictError);

    renderIncoming([notifiedMatch]);
    fireEvent.click(screen.getByRole("button", { name: "Bağış yapabilirim" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeTruthy();
    });
  });
});
