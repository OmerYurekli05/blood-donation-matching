import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { AuthContext, type AuthContextType } from "@/context/AuthContext";
import ProtectedRoute from "./ProtectedRoute";

function renderWithAuth(
  authValue: Partial<AuthContextType>,
  allowedRoles?: ("donor" | "requester" | "admin")[],
  currentPath = "/protected",
): string {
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
      <MemoryRouter initialEntries={[currentPath]}>
        <Routes>
          <Route path="/login" element={<div data-testid="login-page">Giriş Sayfası</div>} />
          <Route element={<ProtectedRoute allowedRoles={allowedRoles} />}>
            <Route
              path="/protected"
              element={<div data-testid="protected-content">Korumalı İçerik</div>}
            />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("F3: ProtectedRoute Bileşeni (ProtectedRoute.test.tsx)", () => {
  it("isLoading true iken yükleniyor durumunu gösterir", () => {
    const html = renderWithAuth({ isLoading: true });
    expect(html).toContain("Yükleniyor...");
    expect(html).not.toContain("Korumalı İçerik");
  });

  it("oturum açılmamışsa korumalı içeriği render etmez (login yönlendirmesi tetikler)", () => {
    const html = renderWithAuth({ isAuthenticated: false, user: null });
    // React Router Navigate bileşeni SSR / renderToStaticMarkup'ta içerik üretmez (null döner)
    expect(html).not.toContain("Korumalı İçerik");
    expect(html).toBe("");
  });

  it("giriş yapılmış ve rol yetkiliyse korumalı içeriği gösterir", () => {
    const html = renderWithAuth(
      {
        isAuthenticated: true,
        user: {
          id: "user-1",
          name: "Test Requester",
          email: "req@example.com",
          phone: null,
          role: "requester",
          createdAt: "2026-10-20T00:00:00.000Z",
          donor: null,
        },
      },
      ["requester"],
    );

    expect(html).toContain("Korumalı İçerik");
  });

  it("giriş yapılmış ancak rol yetkisiz ise (donor iken requester sayfası) 403 uyarısı gösterir", () => {
    const html = renderWithAuth(
      {
        isAuthenticated: true,
        user: {
          id: "user-2",
          name: "Test Donor",
          email: "donor@example.com",
          phone: null,
          role: "donor",
          createdAt: "2026-10-20T00:00:00.000Z",
          donor: {
            bloodType: "A_POS",
            latitude: 37.0,
            longitude: 35.0,
            isAvailable: true,
            gender: null,
            birthDate: null,
            lastDonationDate: null,
          },
        },
      },
      ["requester"],
    );

    expect(html).not.toContain("Korumalı İçerik");
    expect(html).toContain("Yetkisiz Erişim");
    expect(html).toContain("Bu sayfayı görüntülemek için yetkiniz yok.");
    expect(html).toContain("Ana Sayfaya Dön");
  });
});
