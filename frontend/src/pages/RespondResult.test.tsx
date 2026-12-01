// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { apiClient } from "@/api/client";
import RespondConfirm from "./RespondConfirm";
import RespondResult from "./RespondResult";

vi.mock("@/api/client", () => ({
  apiClient: {
    post: vi.fn(),
  },
}));

const mockedPost = vi.mocked(apiClient.post);

function renderRespondRoutes(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/respond" element={<RespondResult />} />
        <Route path="/respond/confirm" element={<RespondConfirm />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  mockedPost.mockReset();
});

describe("N4+N5: RespondResult Sayfası (RespondResult.test.tsx)", () => {
  it("accepted sonucunda teşekkür mesajı ve hastane bilgisini gösterir", () => {
    renderRespondRoutes("/respond?result=accepted&hospital=Balcal%C4%B1%20Hastanesi");
    expect(screen.getByText("Katılımınız için teşekkürler!")).toBeTruthy();
    expect(
      screen.getByText("Hastane: Balcalı Hastanesi, lütfen kimliğinizle başvurun."),
    ).toBeTruthy();
  });

  it("accepted sonucunda hospital yoksa genel başvuru mesajını gösterir", () => {
    renderRespondRoutes("/respond?result=accepted");
    expect(screen.getByText("Katılımınız için teşekkürler!")).toBeTruthy();
    expect(screen.getByText("Lütfen ilgili hastaneye kimliğinizle başvurun.")).toBeTruthy();
  });

  it("declined sonucunda ret onay mesajını gösterir", () => {
    renderRespondRoutes("/respond?result=declined");
    expect(screen.getByRole("heading", { name: "Yanıtınız kaydedildi" })).toBeTruthy();
    expect(screen.getByText(/müsait olmadığınız kaydedildi/i)).toBeTruthy();
  });

  it("already sonucunda daha önce yanıtlandığını bildirir", () => {
    renderRespondRoutes("/respond?result=already");
    expect(screen.getByRole("heading", { name: "Bu talebe zaten yanıt verdiniz" })).toBeTruthy();
  });

  it("expired sonucunda talebin artık geçerli olmadığını bildirir", () => {
    renderRespondRoutes("/respond?result=expired");
    expect(screen.getByRole("heading", { name: "Bu talep artık geçerli değil" })).toBeTruthy();
  });

  it("invalid veya eksik result parametresinde geçersiz bağlantı mesajı gösterir", () => {
    for (const path of ["/respond?result=invalid", "/respond", "/respond?result=bilinmeyen"]) {
      renderRespondRoutes(path);
      expect(screen.getByRole("heading", { name: "Geçersiz bağlantı" })).toBeTruthy();
      cleanup();
    }
  });
});

describe("RespondConfirm Sayfası (iki adımlı e-posta yanıt onayı)", () => {
  it("sayfa açıldığında otomatik POST atmaz, onay butonuna basınca accept gönderip sonuç sayfasına geçer", async () => {
    mockedPost.mockResolvedValue({
      data: { result: "accepted", hospitalName: "Balcalı Hastanesi" },
    });

    renderRespondRoutes(
      "/respond/confirm?token=signed-tok-1&answer=accept&hospital=Balcal%C4%B1%20Hastanesi",
    );

    expect(
      screen.getByRole("heading", {
        name: "Balcalı Hastanesi için kan bağışı talebini kabul etmek istiyor musunuz?",
      }),
    ).toBeTruthy();
    expect(mockedPost).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Evet, bağış yapabilirim" }));

    await waitFor(() => {
      expect(mockedPost).toHaveBeenCalledWith("/matches/respond", {
        token: "signed-tok-1",
        answer: "accept",
      });
    });

    expect(await screen.findByText("Katılımınız için teşekkürler!")).toBeTruthy();
    expect(
      screen.getByText("Hastane: Balcalı Hastanesi, lütfen kimliğinizle başvurun."),
    ).toBeTruthy();
  });

  it("decline onayı butonuna basınca POST atar ve declined sonuç sayfasına geçer", async () => {
    mockedPost.mockResolvedValue({
      data: { result: "declined", hospitalName: "Adana Şehir Hastanesi" },
    });

    renderRespondRoutes(
      "/respond/confirm?token=signed-tok-2&answer=decline&hospital=Adana%20%C5%9Eehir%20Hastanesi",
    );

    expect(
      screen.getByRole("heading", {
        name: "Adana Şehir Hastanesi için kan bağışı talebini reddetmek istiyor musunuz?",
      }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Evet, bu sefer yapamam" }));

    await waitFor(() => {
      expect(mockedPost).toHaveBeenCalledWith("/matches/respond", {
        token: "signed-tok-2",
        answer: "decline",
      });
    });

    expect(await screen.findByRole("heading", { name: "Yanıtınız kaydedildi" })).toBeTruthy();
  });

  it("POST sonucu already dönerse already sonuç sayfasına geçer", async () => {
    mockedPost.mockResolvedValue({
      data: { result: "already" },
    });

    renderRespondRoutes("/respond/confirm?token=signed-tok-3&answer=accept");
    fireEvent.click(screen.getByRole("button", { name: "Evet, bağış yapabilirim" }));

    expect(
      await screen.findByRole("heading", { name: "Bu talebe zaten yanıt verdiniz" }),
    ).toBeTruthy();
  });

  it("token veya answer eksik/hatalıysa POST atmadan invalid sonuç sayfasına yönlendirir", () => {
    renderRespondRoutes("/respond/confirm?answer=accept");
    expect(screen.getByRole("heading", { name: "Geçersiz bağlantı" })).toBeTruthy();
    expect(mockedPost).not.toHaveBeenCalled();
  });

  it("ağ hatasında uyarı gösterir ve onay sayfasında kalır", async () => {
    mockedPost.mockRejectedValue(new Error("Network Error"));

    renderRespondRoutes("/respond/confirm?token=signed-tok-err&answer=accept");
    fireEvent.click(screen.getByRole("button", { name: "Evet, bağış yapabilirim" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent?.length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Evet, bağış yapabilirim" })).toBeTruthy();
  });
});
