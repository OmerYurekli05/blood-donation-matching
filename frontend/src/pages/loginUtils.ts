import type { Role } from "@bdm/shared";

export function isPathAllowedForRole(path: string, role: Role): boolean {
  if (path.startsWith("/requests")) {
    return role === "requester";
  }
  if (path.startsWith("/admin")) {
    return role === "admin";
  }
  if (path.startsWith("/donor")) {
    return role === "donor";
  }
  return true;
}

// Girişten sonra, gidilecek sayfa belirtilmemişse rolün ana sayfası.
const DEFAULT_PATH_BY_ROLE: Partial<Record<Role, string>> = {
  donor: "/donor",
  requester: "/requests",
  admin: "/admin",
};

export function getSafeRedirectPath(nextParam: string | null, role: Role): string {
  const defaultPath = DEFAULT_PATH_BY_ROLE[role] ?? "/";

  if (!nextParam) {
    return defaultPath;
  }

  if (nextParam.startsWith("/") && !nextParam.startsWith("//") && !nextParam.includes("\\")) {
    if (isPathAllowedForRole(nextParam, role)) {
      return nextParam;
    }
  }

  return defaultPath;
}
