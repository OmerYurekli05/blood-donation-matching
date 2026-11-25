import jwt from "jsonwebtoken";
import type { Role } from "@bdm/shared";
import { env } from "../config/env.ts";

// Token ömrü docs/API.md'de 7 gün; yenileme yok.
const TOKEN_TTL = "7d";

export interface TokenPayload {
  sub: string;
  role: Role;
}

export function signToken(user: { id: string; role: Role }): string {
  return jwt.sign({ role: user.role }, env.JWT_SECRET, {
    subject: user.id,
    expiresIn: TOKEN_TTL,
  });
}

export function verifyToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload;
  // Özel amaçlı token'lar (örn. e-posta yanıt token'ı purpose: "match-response") giriş için kabul edilmez.
  if (decoded.purpose !== undefined) {
    throw new Error("Özel amaçlı token oturum doğrulaması için kullanılamaz.");
  }
  return { sub: decoded.sub as string, role: decoded.role as Role };
}
