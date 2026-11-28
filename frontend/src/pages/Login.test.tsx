import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthContext, type AuthContextType } from "@/context/AuthContext";
import Login from "./Login";
import { getSafeRedirectPath, isPathAllowedForRole } from "./loginUtils";

function renderLoginPage(
  authValue?: Partial<AuthContextType>,
  initialEntries: string[] = ["/login"],
): string {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const defaultAuth: AuthContextType = {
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
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={defaultAuth}>
        <MemoryRouter initialEntries={initialEntries}>
          <Login />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

describe("F3: Login Sayfası (Login.test.tsx)", () => {
  describe("Yönlendirme ve Güvenlik Yardımcıları", () => {
    it("requester rolü /requests rotalarına erişebilir", () => {
      expect(isPathAllowedForRole("/requests/new", "requester")).toBe(true);
      expect(isPathAllowedForRole("/requests/123", "requester")).toBe(true);
    });

    it("donor rolü /requests rotalarına erişemez", () => {
      expect(isPathAllowedForRole("/requests/new", "donor")).toBe(false);
      expect(isPathAllowedForRole("/requests/123", "donor")).toBe(false);
    });

    it("requester yetkili olduğu next rotasına güvenle yönlendirilir", () => {
      expect(getSafeRedirectPath("/requests/new", "requester")).toBe("/requests/new");
    });

    it("donor rolü yetkisiz /requests rotası yerine bağışçı paneline yönlendirilir", () => {
      expect(getSafeRedirectPath("/requests/new", "donor")).toBe("/donor");
    });

    it("harici ve güvensiz URL'ler (Open Redirect) engellenir ve varsayılan yola yönlendirilir", () => {
      expect(getSafeRedirectPath("https://malicious-site.com", "requester")).toBe("/requests");
      expect(getSafeRedirectPath("//malicious-site.com", "donor")).toBe("/donor");
      expect(getSafeRedirectPath("/\\malicious-site.com", "donor")).toBe("/donor");
    });

    it("next parametresi yoksa role uygun varsayılan yol döner", () => {
      expect(getSafeRedirectPath(null, "requester")).toBe("/requests");
      expect(getSafeRedirectPath(null, "donor")).toBe("/donor");
      expect(getSafeRedirectPath(null, "admin")).toBe("/admin");
    });

    it("donor rolü bağışçı paneline erişebilir", () => {
      expect(isPathAllowedForRole("/donor", "donor")).toBe(true);
    });

    it("diğer roller bağışçı paneline yönlendirilemez", () => {
      expect(isPathAllowedForRole("/donor", "requester")).toBe(false);
      expect(isPathAllowedForRole("/donor", "admin")).toBe(false);
    });
  });

  describe("Login Sayfası Render Testleri", () => {
    it("başlık ve açıklama metnini gösterir", () => {
      const html = renderLoginPage();
      expect(html).toContain("Giriş Yap");
      expect(html).toContain("Hesabınıza erişmek için bilgilerinizi girin.");
    });

    it("form alanları (e-posta, şifre ve submit butonu) HTML içinde bulunur", () => {
      const html = renderLoginPage();
      expect(html).toContain('id="email"');
      expect(html).toContain('id="password"');
      expect(html).toContain("Giriş Yap");
    });

    it("kayıt sayfasına bağlantı içerir", () => {
      const html = renderLoginPage();
      expect(html).toContain('href="/register"');
      expect(html).toContain("Bağışçı olarak kaydolun");
    });
  });
});
