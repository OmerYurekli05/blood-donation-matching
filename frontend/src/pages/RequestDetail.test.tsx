// @vitest-environment jsdom

import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MATCH_STATUSES,
  MATCH_STATUS_LABELS,
  type BloodRequestDto,
  type MatchDto,
  type MatchesResponse,
} from "@bdm/shared";
import { apiClient } from "@/api/client";
import MatchStatusBadge from "@/components/MatchStatusBadge";
import RequestDetail from "./RequestDetail";
import { summarizeMatches } from "./requestDetailUtils";

vi.mock("@/api/client", () => ({
  apiClient: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}));

vi.mock("@/components/ResultMap", () => ({
  default: () => <div data-testid="result-map" />,
}));

const mockRequest: BloodRequestDto = {
  id: "req-1",
  patientBloodType: "A_POS",
  unitsNeeded: 2,
  hospitalName: "Balcalı Hastanesi",
  latitude: 37.0602,
  longitude: 35.3597,
  urgency: "critical",
  status: "open",
  searchRadiusKm: 10,
  matchCount: 4,
  createdAt: "2026-11-30T10:00:00.000Z",
  expiresAt: "2026-12-02T10:00:00.000Z",
};

const sampleMatches: MatchDto[] = [
  {
    id: "match-acc",
    rank: 1,
    status: "accepted",
    notifiedAt: "2026-11-30T11:32:00.000Z",
    distanceKm: 2.4,
    roadDistanceKm: 3.1,
    roadDurationMin: 7,
    distanceSource: "osrm",
    score: 0.92,
    donor: {
      id: "donor-1",
      name: "Ayşe Yılmaz",
      bloodType: "O_NEG",
      latitude: 37.05,
      longitude: 35.35,
      phone: "+905551112233",
    },
  },
  {
    id: "match-not",
    rank: 2,
    status: "notified",
    notifiedAt: "2026-11-30T11:32:00.000Z",
    distanceKm: 4.0,
    roadDistanceKm: null,
    roadDurationMin: null,
    distanceSource: "haversine",
    score: 0.78,
    donor: {
      id: "donor-2",
      name: "Mehmet Kaya",
      bloodType: "A_POS",
      latitude: 37.04,
      longitude: 35.34,
      phone: null,
    },
  },
  {
    id: "match-dec",
    rank: 3,
    status: "declined",
    notifiedAt: "2026-11-30T11:32:00.000Z",
    distanceKm: 5.5,
    roadDistanceKm: null,
    roadDurationMin: null,
    distanceSource: "haversine",
    score: 0.71,
    donor: {
      id: "donor-3",
      name: "Zeynep Demir",
      bloodType: "A_NEG",
      latitude: 37.03,
      longitude: 35.33,
      phone: null,
    },
  },
  {
    id: "match-pen",
    rank: 4,
    status: "pending",
    notifiedAt: null,
    distanceKm: 7.2,
    roadDistanceKm: null,
    roadDurationMin: null,
    distanceSource: "haversine",
    score: 0.65,
    donor: {
      id: "donor-4",
      name: "Can Koç",
      bloodType: "O_POS",
      latitude: 37.02,
      longitude: 35.32,
      phone: null,
    },
  },
];

function renderRequestDetail(
  request: BloodRequestDto = mockRequest,
  matches: MatchDto[] = sampleMatches,
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  const matchesResponse: MatchesResponse = {
    requestId: request.id,
    searchRadiusKm: request.searchRadiusKm,
    matches,
  };

  queryClient.setQueryData(["request", request.id], request);
  queryClient.setQueryData(["request-matches", request.id], matchesResponse);

  vi.mocked(apiClient.get).mockImplementation(async (url: string) => {
    if (url.endsWith("/matches")) {
      return { data: matchesResponse };
    }
    return { data: { request } };
  });

  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[`/requests/${request.id}`]}>
          <Routes>
            <Route path="/requests/:id" element={<RequestDetail />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    ),
  };
}

describe("F14: Talep Detayı Eşleşme Durumu ve Otomatik Yenileme", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("MatchStatusBadge her eşleşme durumu için MATCH_STATUS_LABELS metnini gösterir", () => {
    for (const status of MATCH_STATUSES) {
      const { unmount } = render(<MatchStatusBadge status={status} />);
      expect(screen.getByText(MATCH_STATUS_LABELS[status])).toBeTruthy();
      unmount();
    }
  });

  it("summarizeMatches bildirim giden, kabul, ret ve bekleyen sayılarını doğru hesaplar", () => {
    expect(summarizeMatches(sampleMatches)).toEqual({
      notified: 3,
      accepted: 1,
      declined: 1,
      pending: 1,
    });
  });

  it("özet sayaçları, durum rozetlerini, mesafe kaynağını, bildirim saatini ve kabul edenin telefonunu gösterir", () => {
    renderRequestDetail();

    expect(screen.getByTestId("match-summary").textContent).toContain(
      "3 kişiye bildirim gitti · 1 kabul · 1 ret · 1 sırada bekliyor",
    );
    expect(screen.getByText("Kabul etti")).toBeTruthy();
    expect(screen.getByText("Bildirildi")).toBeTruthy();
    expect(screen.getByText("Reddetti")).toBeTruthy();
    expect(screen.getByText("Bildirim bekliyor")).toBeTruthy();
    expect(screen.getByText("Yol mesafesi")).toBeTruthy();
    expect(screen.getAllByText("Kuş uçuşu").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/'de e-posta gönderildi/).length).toBe(3);

    const phoneLink = screen.getByRole("link", { name: "+905551112233" });
    expect(phoneLink.getAttribute("href")).toBe("tel:+905551112233");

    // Yalnızca accepted bağışçıda "Bağış yaptı" butonu görünür
    expect(screen.getAllByRole("button", { name: "Bağış yaptı" })).toHaveLength(1);
  });

  it("'Bağış yaptı' butonuna basılıp onaylanınca PATCH /requests/:id/matches/:matchId gönderir", async () => {
    vi.mocked(apiClient.patch).mockResolvedValue({ data: { match: sampleMatches[0] } });

    renderRequestDetail();

    fireEvent.click(screen.getByRole("button", { name: "Bağış yaptı" }));

    expect(window.confirm).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(apiClient.patch).toHaveBeenCalledWith("/requests/req-1/matches/match-acc", {
        status: "donated",
      });
    });
  });

  it("window.confirm iptal edilirse PATCH isteği göndermez", () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);

    renderRequestDetail();
    fireEvent.click(screen.getByRole("button", { name: "Bağış yaptı" }));

    expect(apiClient.patch).not.toHaveBeenCalled();
  });

  it("eşleşme yoksa 50 km içinde uyumlu bağışçı bulunamadı bilgisini gösterir", () => {
    renderRequestDetail({ ...mockRequest, matchCount: 0 }, []);

    expect(
      screen.getByText(
        "50 km içinde uyumlu bağışçı bulunamadı. Yeni uygun bağışçı kaydolursa otomatik olarak bildirim gönderilecek.",
      ),
    ).toBeTruthy();
  });
});
