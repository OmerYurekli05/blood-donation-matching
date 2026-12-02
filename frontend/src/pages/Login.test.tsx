/**
 * @vitest-environment jsdom
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { render, screen, fireEvent, act, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthContext, type AuthContextType } from "@/context/AuthContext";
import i18n from "@/i18n";
import { AxiosError, AxiosHeaders } from "axios";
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

function renderLoginWithDom(authValue?: Partial<AuthContextType>) {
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

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={defaultAuth}>
        <MemoryRouter initialEntries={["/login"]}>
          <Login />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

describe("F3: Login Sayfası (Login.test.tsx)", () => {
  afterEach(() => {
    cleanup();
  });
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
      renderLoginWithDom();
      expect(screen.getByRole("link", { name: "Kayıt olun" }).getAttribute("href")).toBe(
        "/register",
      );
    });
  });

  describe("Hata Mesajları ve Dil Değişimi", () => {
    it("doğrulama hatası oluştuğunda dil değişiminde hata mesajı dinamik güncellenir", async () => {
      renderLoginWithDom();

      // Formu boş gönder
      const form = screen.getByRole("button", { name: "Giriş Yap" }).closest("form")!;
      fireEvent.submit(form);

      // Türkçe hata mesajı görünmeli
      expect(screen.getByRole("alert").textContent).toContain("Geçerli bir e-posta adresi girin.");

      // Dil İngilizce'ye çevrilince ekrandaki hata dinamik güncellenmeli
      await act(async () => {
        await i18n.changeLanguage("en");
      });

      expect(screen.getByRole("alert").textContent).toContain(
        "Please enter a valid email address.",
      );

      // Tekrar Türkçe'ye çevrilince geri dönmeli
      await act(async () => {
        await i18n.changeLanguage("tr");
      });

      expect(screen.getByRole("alert").textContent).toContain("Geçerli bir e-posta adresi girin.");
    });

    it("API INVALID_CREDENTIALS hatası alındığında dil değişiminde hata mesajı dinamik güncellenir", async () => {
      const headers = new AxiosHeaders();
      const mockError = new AxiosError("Unauthorized", "ERR_BAD_REQUEST", undefined, undefined, {
        data: { error: { code: "INVALID_CREDENTIALS", message: "E-posta veya şifre hatalı." } },
        status: 401,
        statusText: "Unauthorized",
        headers,
        config: { headers },
      });

      const loginMock = vi.fn().mockRejectedValue(mockError);
      renderLoginWithDom({ login: loginMock });

      fireEvent.change(screen.getByLabelText("E-posta *"), {
        target: { value: "test@example.com" },
      });
      fireEvent.change(screen.getByLabelText("Şifre *"), {
        target: { value: "password123" },
      });

      const form = screen.getByRole("button", { name: "Giriş Yap" }).closest("form")!;
      await act(async () => {
        fireEvent.submit(form);
      });

      expect(screen.getByRole("alert").textContent).toContain("E-posta veya şifre hatalı.");

      // Dil değiştirildiğinde ekrandaki API hata mesajı güncellenir
      await act(async () => {
        await i18n.changeLanguage("en");
      });

      expect(screen.getByRole("alert").textContent).toContain("Invalid email or password.");
    });

    it("bilinmeyen bir API hata kodu geldiğinde sunucunun orijinal mesajı fallback olarak gösterilir", async () => {
      const serverCustomMessage = "Kullanıcı hesabı dondurulmuş.";
      const headers = new AxiosHeaders();
      const mockError = new AxiosError("Forbidden", "ERR_BAD_REQUEST", undefined, undefined, {
        data: { error: { code: "ACCOUNT_SUSPENDED_XYZ", message: serverCustomMessage } },
        status: 403,
        statusText: "Forbidden",
        headers,
        config: { headers },
      });

      const loginMock = vi.fn().mockRejectedValue(mockError);
      renderLoginWithDom({ login: loginMock });

      fireEvent.change(screen.getByLabelText("E-posta *"), {
        target: { value: "test@example.com" },
      });
      fireEvent.change(screen.getByLabelText("Şifre *"), {
        target: { value: "password123" },
      });

      const form = screen.getByRole("button", { name: "Giriş Yap" }).closest("form")!;
      await act(async () => {
        fireEvent.submit(form);
      });

      // Bilinmeyen hata kodunda orijinal sunucu mesajı görüntülenir
      expect(screen.getByRole("alert").textContent).toContain(serverCustomMessage);

      // Dil değiştirilse de çevirisi olmayan bilinmeyen kod için fallback mesajı korunur
      await act(async () => {
        await i18n.changeLanguage("en");
      });

      expect(screen.getByRole("alert").textContent).toContain(serverCustomMessage);
    });
  });
});
