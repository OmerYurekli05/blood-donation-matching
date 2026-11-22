import type { Role } from "@bdm/shared";

export function isPathAllowedForRole(path: string, role: Role): boolean {
  if (path.startsWith("/requests")) {
    return role === "requester";
  }
  return true;
}

export function getSafeRedirectPath(nextParam: string | null, role: Role): string {
  const defaultPath = role === "requester" ? "/requests/new" : "/";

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
