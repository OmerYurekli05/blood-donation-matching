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

describe("F8: NavBar Bileşeni (NavBar.test.tsx)", () => {
  it("oturum kapalıyken Giriş Yap ve Kayıt Ol linklerini gösterir", () => {
    const html = renderNavBar({ isAuthenticated: false, user: null });

    expect(html).toContain("Giriş Yap");
    expect(html).toContain("Kayıt Ol");
    expect(html).toContain("Talep Oluştur");
    expect(html).not.toContain("Çıkış Yap");
  });

  it("oturum kapalıyken hamburger butonunu render eder (aria-label ve aria-expanded)", () => {
    const html = renderNavBar({ isAuthenticated: false, user: null });

    // aria-label should indicate open action when closed
    expect(html).toContain('aria-label="Menüyü aç"');
    // aria-expanded="false" when closed
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="mobile-menu"');
  });

  it("requester oturumu açıkken kullanıcı adı, rol rozeti ve Çıkış Yap gösterir", () => {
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

    expect(html).toContain(">Mehmet Demir</span>");
    expect(html).toContain(">Talep eden</span>");
    expect(html).toContain("Talep Oluştur");
    expect(html).toContain("Çıkış Yap");
    expect(html).not.toContain("Giriş Yap");
    expect(html).not.toContain("Kayıt Ol");
    expect(html).toContain("Taleplerim");
    expect(html).toContain('href="/requests"');
    expect(html).toContain('href="/requests/new"');
    expect(html).not.toContain("Bağışçı Paneli");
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

    expect(html).toContain(">Ayşe Kaya</span>");
    expect(html).toContain(">Bağışçı</span>");
    expect(html).toContain("Bağışçı Paneli");
    expect(html).toContain('href="/donor"');
    expect(html).not.toContain("Taleplerim");
    expect(html).not.toContain("Talep Oluştur");
    expect(html).toContain("Çıkış Yap");
  });

  it("hamburger butonu erişilebilir aria nitelikleriyle render edilir", () => {
    // SSR'da menuOpen=false → mobile dropdown render edilmez (useState başlangıcı false).
    // Ama hamburger butonu her zaman render edilmeli ve doğru aria bağlantısını taşımalı.
    const html = renderNavBar({ isAuthenticated: false, user: null });

    expect(html).toContain('aria-controls="mobile-menu"');
    expect(html).toContain("<nav");
    // Nav has correct z-index for overlay
    expect(html).toContain("z-50");
  });
});
