import axios from "axios";

export const TOKEN_STORAGE_KEY = "bdm.token";

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage write errors (e.g. private mode, quota)
  }
}

export function removeStoredToken(): void {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage remove errors
  }
}

export const apiClient = axios.create({
  baseURL: "/api",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const url = error.config?.url ?? "";
      // /auth/login and /auth/register 401 are normal credential/validation errors
      if (!url.includes("/auth/login") && !url.includes("/auth/register")) {
        removeStoredToken();
        // Avoid dispatching unauthorized event for /auth/me to prevent redirect loops on public pages
        if (!url.includes("/auth/me")) {
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("auth:unauthorized"));
          }
        }
      }
    }
    return Promise.reject(error);
  },
);
