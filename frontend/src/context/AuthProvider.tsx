import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import type { AuthResponse, MeResponse, UserDto } from "@bdm/shared";
import { apiClient, getStoredToken, removeStoredToken, setStoredToken } from "@/api/client";
import { AuthContext, type AuthContextType } from "./AuthContext";

// Sunucu uyku modundan uyanırken oluşan geçici hatalarda tek yeniden deneme beklemesi.
const SESSION_RETRY_DELAY_MS = 3_000;

function isUnauthorizedError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<UserDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getStoredToken()));

  // Uygulama açılışında kayıtlı token varsa oturumu doğrula.
  useEffect(() => {
    const storedToken = getStoredToken();
    if (!storedToken) {
      return;
    }

    let isMounted = true;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;

    const loadSession = (canRetry: boolean) => {
      apiClient
        .get<MeResponse>("/auth/me")
        .then((res) => {
          if (!isMounted || getStoredToken() !== storedToken) {
            return;
          }
          setUser(res.data.user);
          setToken(storedToken);
          setIsLoading(false);
        })
        .catch((err: unknown) => {
          if (!isMounted || getStoredToken() !== storedToken) {
            return;
          }

          if (isUnauthorizedError(err)) {
            removeStoredToken();
            setToken(null);
            setUser(null);
            setIsLoading(false);
            return;
          }

          // Ağ hatası, zaman aşımı veya 5xx: token'ı silme, bir kez yeniden dene.
          if (canRetry) {
            retryTimer = setTimeout(() => {
              if (isMounted && getStoredToken() === storedToken) {
                loadSession(false);
              }
            }, SESSION_RETRY_DELAY_MS);
            return;
          }

          setUser(null);
          setIsLoading(false);
        });
    };

    loadSession(true);

    return () => {
      isMounted = false;
      if (retryTimer !== undefined) {
        clearTimeout(retryTimer);
      }
    };
  }, []);

  const logout = useCallback(() => {
    removeStoredToken();
    setToken(null);
    setUser(null);
    setIsLoading(false);
  }, []);

  // Listen for unauthorized 401 events from axios interceptor
  useEffect(() => {
    function handleUnauthorized() {
      logout();
    }

    if (typeof window !== "undefined") {
      window.addEventListener("auth:unauthorized", handleUnauthorized);
      return () => {
        window.removeEventListener("auth:unauthorized", handleUnauthorized);
      };
    }
  }, [logout]);

  const loginWithResponse = useCallback((authResponse: AuthResponse) => {
    setStoredToken(authResponse.token);
    setToken(authResponse.token);
    setUser(authResponse.user);
    setIsLoading(false);
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthResponse> => {
      const response = await apiClient.post<AuthResponse>("/auth/login", { email, password });
      loginWithResponse(response.data);
      return response.data;
    },
    [loginWithResponse],
  );

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isLoading,
      login,
      loginWithResponse,
      logout,
    }),
    [user, token, isLoading, login, loginWithResponse, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
