import type { RequestHandler } from "express";
import { ROLES, type Role } from "@bdm/shared";
import { HttpError } from "../utils/http-error.ts";
import { verifyToken } from "../utils/jwt.ts";

// Oturumdaki kullanıcı: requireAuth başarılıysa req.user dolu olur (B4).
export interface AuthUser {
  id: string;
  role: Role;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const unauthorized = () => new HttpError(401, "UNAUTHORIZED", "Oturum açmanız gerekiyor.");

// "Authorization: Bearer <token>" başlığını çözer ve req.user'ı yazar.
// Token yok, geçersiz ya da süresi dolmuşsa 401 UNAUTHORIZED.
export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  const match = header?.match(/^Bearer\s+(\S+)$/i);
  if (!match) {
    throw unauthorized();
  }

  let payload;
  try {
    payload = verifyToken(match[1]);
  } catch {
    throw unauthorized();
  }
  if (!payload.sub || !(ROLES as readonly string[]).includes(payload.role)) {
    throw unauthorized();
  }

  req.user = { id: payload.sub, role: payload.role };
  next();
};

// requireAuth'tan sonra kullanılır. Rol yetmiyorsa 403 FORBIDDEN.
// Kullanım: router.post("/requests", requireAuth, requireRole("requester"), handler)
export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      throw unauthorized();
    }
    if (!roles.includes(req.user.role)) {
      throw new HttpError(403, "FORBIDDEN", "Bu işlem için yetkiniz yok.");
    }
    next();
  };
}
