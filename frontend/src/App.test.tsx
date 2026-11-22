import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { AuthContext, type AuthContextType } from "@/context/AuthContext";
import { vi } from "vitest";
import Home from "./pages/Home";

function makeAuth(partial: Partial<AuthContextType> = {}): AuthContextType {
  return {
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: false,
    login: vi.fn(),
    loginWithResponse: vi.fn(),
    logout: vi.fn(),
    ...partial,
  };
}

function renderHome(auth: Partial<AuthContextType> = {}) {
  return renderToStaticMarkup(
    <AuthContext.Provider value={makeAuth(auth)}>
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("F8: Home Sayfası (App.test.tsx)", () => {
  it("başlık ve Türkçe içerik gösterir", () => {
    const html = renderHome();

    expect(html).toContain("Blood Donation Matching");
    expect(html).toContain("Acil Kan İhtiyacında");
    expect(html).toContain("Nasıl Çalışır?");
    expect(html).toContain("Kan Grubu Uyumluluğu Hakkında");
  });

  it("'Bağışçı Ol' butonu /register'a yönlendirir", () => {
    const html = renderHome();

    expect(html).toContain('href="/register"');
    expect(html).toContain("Bağışçı Ol");
  });

  it("oturum açılmamışken 'Acil Kan Talebi' /register?role=requester'a yönlendirir", () => {
    const html = renderHome({ isAuthenticated: false, user: null });

    expect(html).toContain('href="/register?role=requester"');
    expect(html).toContain("Acil Kan Talebi");
  });

  it("oturum açıkken 'Acil Kan Talebi' /requests/new'e yönlendirir", () => {
    const html = renderHome({
      isAuthenticated: true,
      user: {
        id: "req-1",
        name: "Test Kullanıcı",
        email: "test@example.com",
        phone: null,
        role: "requester",
        createdAt: "2026-10-20T00:00:00.000Z",
        donor: null,
      },
    });

    expect(html).toContain('href="/requests/new"');
  });

  it("'Nasıl Çalışır?' bölümünde 4 adımı gösterir", () => {
    const html = renderHome();

    expect(html).toContain("Kaydol");
    expect(html).toContain("Talep Oluştur");
    expect(html).toContain("Uyumlu ve Yakın Bağışçılar Bulunur");
    expect(html).toContain("E-posta ile Haber Verilir");
  });

  it("kan grubu bilgilendirme kutusunu gösterir", () => {
    const html = renderHome();

    expect(html).toContain("0 Rh- (O negatif)");
    expect(html).toContain("AB Rh+ (AB pozitif)");
    expect(html).toContain("Genel vericidir");
    expect(html).toContain("Genel alıcıdır");
  });
});
