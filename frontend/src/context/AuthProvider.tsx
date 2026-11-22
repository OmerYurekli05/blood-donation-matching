import React, { useCallback, useEffect, useMemo, useState } from "react";
import type { AuthResponse, MeResponse, UserDto } from "@bdm/shared";
import { apiClient, getStoredToken, removeStoredToken, setStoredToken } from "@/api/client";
import { AuthContext, type AuthContextType } from "./AuthContext";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<UserDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getStoredToken()));

  // Initialize session on mount
  useEffect(() => {
    const storedToken = getStoredToken();
    if (!storedToken) {
      return;
    }

    let isMounted = true;
    apiClient
      .get<MeResponse>("/auth/me")
      .then((res) => {
        if (isMounted) {
          setUser(res.data.user);
          setToken(storedToken);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          removeStoredToken();
          setToken(null);
          setUser(null);
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const logout = useCallback(() => {
    removeStoredToken();
    setToken(null);
    setUser(null);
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
