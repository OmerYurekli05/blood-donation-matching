// @vitest-environment jsdom

import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient, getStoredToken, TOKEN_STORAGE_KEY } from "@/api/client";
import { AuthProvider, useAuth } from "./AuthContext";

function AuthStatus() {
  const { user, token, isAuthenticated, isLoading } = useAuth();
  return (
    <div>
      <span data-testid="loading">{String(isLoading)}</span>
      <span data-testid="authenticated">{String(isAuthenticated)}</span>
      <span data-testid="token">{token ?? "null"}</span>
      <span data-testid="user">{user?.email ?? "null"}</span>
    </div>
  );
}

describe("AuthProvider oturum başlangıcı", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("401 hatasında kayıtlı token'ı siler ve oturumu kapatır", async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, "expired-token");

    const headers = new AxiosHeaders();
    const unauthorizedError = new AxiosError(
      "Unauthorized",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        data: { error: { code: "UNAUTHORIZED", message: "Oturum açmanız gerekiyor." } },
        status: 401,
        statusText: "Unauthorized",
        headers,
        config: { headers },
      },
    );
    const getSpy = vi.spyOn(apiClient, "get").mockRejectedValue(unauthorizedError);

    render(
      <AuthProvider>
        <AuthStatus />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });

    expect(getSpy).toHaveBeenCalledTimes(1);
    expect(getSpy).toHaveBeenCalledWith("/auth/me");
    expect(getStoredToken()).toBeNull();
    expect(screen.getByTestId("token").textContent).toBe("null");
    expect(screen.getByTestId("user").textContent).toBe("null");
    expect(screen.getByTestId("authenticated").textContent).toBe("false");
  });

  it("ağ hatası veya zaman aşımında token'ı korur, bir kez yeniden dener", async () => {
    vi.useFakeTimers();
    localStorage.setItem(TOKEN_STORAGE_KEY, "saved-token");

    const timeoutError = new AxiosError("timeout of 10000ms exceeded", "ECONNABORTED");
    const getSpy = vi.spyOn(apiClient, "get").mockRejectedValue(timeoutError);

    render(
      <AuthProvider>
        <AuthStatus />
      </AuthProvider>,
    );

    // İlk isteğin reddini ve 3 sn sonraki tek yeniden denemeyi tamamla.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
      await vi.advanceTimersByTimeAsync(3_000);
    });

    expect(getSpy).toHaveBeenCalledTimes(2);
    expect(getStoredToken()).toBe("saved-token");
    expect(screen.getByTestId("token").textContent).toBe("saved-token");
    expect(screen.getByTestId("user").textContent).toBe("null");
    expect(screen.getByTestId("loading").textContent).toBe("false");
    expect(screen.getByTestId("authenticated").textContent).toBe("false");
  });
});
