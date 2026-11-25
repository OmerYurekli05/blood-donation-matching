import jwt from "jsonwebtoken";
import { env } from "../config/env.ts";

export const MATCH_RESPONSE_PURPOSE = "match-response";

export interface MatchResponseTokenPayload {
  matchId: string;
}

/**
 * Tek bir eşleşmeye özel, talebin son kullanma tarihine kadar geçerli imzalı yanıt token'ı üretir (N4).
 * payload.purpose = "match-response" olduğundan giriş (auth) token'ı olarak kullanılamaz.
 */
export function signMatchResponseToken(matchId: string, expiresAt: Date): string {
  return jwt.sign(
    {
      purpose: MATCH_RESPONSE_PURPOSE,
      exp: Math.floor(expiresAt.getTime() / 1000),
    },
    env.JWT_SECRET,
    {
      subject: matchId,
    },
  );
}

/**
 * E-posta yanıt linkinden gelen token'ı doğrular ve matchId döner.
 * Süresi dolmuşsa jwt.TokenExpiredError fırlatır; imza veya purpose hatalıysa Error fırlatır.
 */
export function verifyMatchResponseToken(token: string): MatchResponseTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (
    typeof decoded !== "object" ||
    decoded === null ||
    decoded.purpose !== MATCH_RESPONSE_PURPOSE ||
    typeof decoded.sub !== "string" ||
    decoded.sub.length === 0
  ) {
    throw new Error("Geçersiz eşleşme yanıt token'ı.");
  }
  return { matchId: decoded.sub };
}
