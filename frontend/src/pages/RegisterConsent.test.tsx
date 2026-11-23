/**
 * @vitest-environment jsdom
 */

import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { AuthContext, type AuthContextType } from "@/context/AuthContext";
import { apiClient } from "@/api/client";
import Register from "./Register";

vi.mock("@/api/client", () => ({
  apiClient: {
    post: vi.fn(),
  },
}));

vi.mock("@/components/LocationPicker", () => ({
  default: () => <div data-testid="location-picker" />,
}));

describe("F15: KVKK açık rıza kontrolü", () => {
  it("onay verilmediğinde kayıt isteği göndermez", () => {
    const queryClient = new QueryClient();

    const authValue: AuthContextType = {
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      loginWithResponse: vi.fn(),
      logout: vi.fn(),
    };

    render(
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider value={authValue}>
          <MemoryRouter initialEntries={["/register?role=requester"]}>
            <Register />
          </MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>,
    );

    fireEvent.change(screen.getByLabelText("Ad Soyad *"), {
      target: { value: "Ayşe Yılmaz" },
    });

    fireEvent.change(screen.getByLabelText("E-posta *"), {
      target: { value: "ayse@example.com" },
    });

    fireEvent.change(screen.getByLabelText("Şifre *"), {
      target: { value: "GucluSifre123" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Talep Eden Olarak Kaydol" }));

    expect(screen.getByText("Devam etmek için açık rıza onayı gerekli.")).toBeTruthy();

    expect(apiClient.post).not.toHaveBeenCalled();
  });
});
