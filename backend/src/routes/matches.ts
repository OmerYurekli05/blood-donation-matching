import { Router } from "express";
import jwt from "jsonwebtoken";
import {
  respondMatchByTokenSchema,
  respondMatchQuerySchema,
  respondMatchSchema,
  type MatchResponseAnswer,
  type MatchResponseResult,
  type RespondMatchByTokenInput,
  type RespondMatchByTokenResponse,
  type RespondMatchInput,
  type RespondMatchResponse,
} from "@bdm/shared";
import { env } from "../config/env.ts";
import { requireAuth, requireRole } from "../middleware/auth.ts";
import { validateBody } from "../middleware/validate.ts";
import {
  getMatchResponsePreview,
  MATCH_EXPIRED_MESSAGE,
  respondToMatch,
} from "../services/match-response.ts";
import { HttpError } from "../utils/http-error.ts";
import { verifyMatchResponseToken } from "../utils/match-token.ts";

export const matchesRouter = Router();

function buildRespondRedirectUrl(result: MatchResponseResult, hospitalName?: string): string {
  const base = env.APP_URL.replace(/\/$/, "");
  const params = new URLSearchParams({ result });
  if (hospitalName) {
    params.set("hospital", hospitalName);
  }
  return `${base}/respond?${params.toString()}`;
}

function buildRespondConfirmUrl(
  token: string,
  answer: MatchResponseAnswer,
  hospitalName: string,
): string {
  const base = env.APP_URL.replace(/\/$/, "");
  const params = new URLSearchParams({ token, answer, hospital: hospitalName });
  return `${base}/respond/confirm?${params.toString()}`;
}

function mapMatchErrorToResult(err: unknown): MatchResponseResult | null {
  if (err instanceof HttpError) {
    if (err.code === "NOT_FOUND") {
      return "invalid";
    }
    if (err.code === "INVALID_STATUS") {
      return err.message === MATCH_EXPIRED_MESSAGE ? "expired" : "already";
    }
  }
  return null;
}

// E-postadaki imzalı link açıldığında durumu DEĞİŞTİRMEZ (güvenlik tarayıcılarının
// ön-taramasına karşı iki adımlı onay). Geçerliyse frontend /respond/confirm sayfasına,
// değilse doğrudan /respond?result=... sonuç sayfasına 302 yönlendirir.
matchesRouter.get("/matches/respond", async (req, res) => {
  const parsed = respondMatchQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.redirect(302, buildRespondRedirectUrl("invalid"));
    return;
  }

  let matchId: string;
  try {
    ({ matchId } = verifyMatchResponseToken(parsed.data.token));
  } catch (err) {
    const result: MatchResponseResult =
      err instanceof jwt.TokenExpiredError ? "expired" : "invalid";
    res.redirect(302, buildRespondRedirectUrl(result));
    return;
  }

  try {
    const preview = await getMatchResponsePreview(matchId);
    res.redirect(
      302,
      buildRespondConfirmUrl(parsed.data.token, parsed.data.answer, preview.hospitalName),
    );
  } catch (err) {
    const result = mapMatchErrorToResult(err);
    if (result) {
      res.redirect(302, buildRespondRedirectUrl(result));
      return;
    }
    throw err;
  }
});

// Onay sayfasındaki butondan imzalı token ile kabul / ret (giriş gerekmez).
matchesRouter.post(
  "/matches/respond",
  validateBody(respondMatchByTokenSchema),
  async (req, res) => {
    const { token, answer } = req.body as RespondMatchByTokenInput;

    let matchId: string;
    try {
      ({ matchId } = verifyMatchResponseToken(token));
    } catch (err) {
      const result: MatchResponseResult =
        err instanceof jwt.TokenExpiredError ? "expired" : "invalid";
      const body: RespondMatchByTokenResponse = { result };
      res.json(body);
      return;
    }

    try {
      const response = await respondToMatch(matchId, answer);
      const result: MatchResponseResult =
        response.match.status === "accepted" ? "accepted" : "declined";
      const body: RespondMatchByTokenResponse = {
        result,
        hospitalName: response.request.hospitalName,
        match: response.match,
        request: response.request,
      };
      res.json(body);
    } catch (err) {
      const result = mapMatchErrorToResult(err);
      if (result) {
        const body: RespondMatchByTokenResponse = { result };
        res.json(body);
        return;
      }
      throw err;
    }
  },
);

// Bağışçı panelinden kabul / ret (N4+N5). Yalnızca giriş yapmış "donor" kendi eşleşmesine yanıt verebilir.
matchesRouter.post(
  "/matches/:id/respond",
  requireAuth,
  requireRole("donor"),
  validateBody(respondMatchSchema),
  async (req, res) => {
    const { answer } = req.body as RespondMatchInput;
    const matchId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const body: RespondMatchResponse = await respondToMatch(matchId, answer, {
      donorId: req.user!.id,
    });
    res.json(body);
  },
);
