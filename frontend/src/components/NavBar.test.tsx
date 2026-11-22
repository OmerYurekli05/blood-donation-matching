import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { AuthContext, type AuthContextType } from "@/context/AuthContext";
import NavBar from "./NavBar";

function renderNavBar(authValue: Partial<AuthContextType>): string {
  const fullAuth: AuthContextType = {
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: false,
    login: vi.fn(),
    loginWithResponse: vi.fn(),
    logout: vi.fn(),
    ...authValue,
  };

  return renderToStaticMarkup(
    <AuthContext.Provider value={fullAuth}>
      <MemoryRouter>
        <NavBar />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("F3: NavBar Bileşeni (NavBar.test.tsx)", () => {
  it("oturum kapalıyken Giriş Yap ve Bağışçı Kaydı linklerini gösterir", () => {
    const html = renderNavBar({ isAuthenticated: false, user: null });

    expect(html).toContain("Ana Sayfa");
    expect(html).toContain("Giriş Yap");
    expect(html).toContain("Bağışçı Kaydı");
    expect(html).toContain("Talep Oluştur");
    expect(html).not.toContain("Çıkış Yap");
  });

  it("requester oturumu açıkken kullanıcı adı, rol rozeti, Talep Oluştur ve Çıkış Yap gösterir", () => {
    const html = renderNavBar({
      isAuthenticated: true,
      user: {
        id: "req-1",
        name: "Mehmet Demir",
        email: "mehmet@example.com",
        phone: null,
        role: "requester",
        createdAt: "2026-10-20T00:00:00.000Z",
        donor: null,
      },
    });

    expect(html).toContain("Mehmet Demir (Talep eden)");
    expect(html).toContain("Talep Oluştur");
    expect(html).toContain("Çıkış Yap");
    expect(html).not.toContain("Giriş Yap");
    expect(html).not.toContain("Bağışçı Kaydı");
  });

  it("donor oturumu açıkken Talep Oluştur linkini göstermez", () => {
    const html = renderNavBar({
      isAuthenticated: true,
      user: {
        id: "donor-1",
        name: "Ayşe Kaya",
        email: "ayse@example.com",
        phone: null,
        role: "donor",
        createdAt: "2026-10-20T00:00:00.000Z",
        donor: {
          bloodType: "O_NEG",
          latitude: 37.0,
          longitude: 35.0,
          isAvailable: true,
          gender: null,
          birthDate: null,
          lastDonationDate: null,
        },
      },
    });

    expect(html).toContain("Ayşe Kaya (Bağışçı)");
    expect(html).not.toContain("Talep Oluştur");
    expect(html).toContain("Çıkış Yap");
  });
});
