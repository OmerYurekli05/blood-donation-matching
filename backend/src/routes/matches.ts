import { Router } from "express";
import jwt from "jsonwebtoken";
import {
  respondMatchQuerySchema,
  respondMatchSchema,
  type MatchResponseResult,
  type RespondMatchInput,
  type RespondMatchResponse,
} from "@bdm/shared";
import { env } from "../config/env.ts";
import { requireAuth, requireRole } from "../middleware/auth.ts";
import { validateBody } from "../middleware/validate.ts";
import { MATCH_EXPIRED_MESSAGE, respondToMatch } from "../services/match-response.ts";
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

// E-postadaki imzalı linkten kabul / ret (N4+N5). Giriş gerekmez; sonuç frontend /respond sayfasına 302 yönlendirilir.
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
    const response = await respondToMatch(matchId, parsed.data.answer);
    if (response.match.status === "accepted") {
      res.redirect(302, buildRespondRedirectUrl("accepted", response.request.hospitalName));
      return;
    }
    res.redirect(302, buildRespondRedirectUrl("declined"));
  } catch (err) {
    if (err instanceof HttpError) {
      if (err.code === "NOT_FOUND") {
        res.redirect(302, buildRespondRedirectUrl("invalid"));
        return;
      }
      if (err.code === "INVALID_STATUS") {
        const result: MatchResponseResult =
          err.message === MATCH_EXPIRED_MESSAGE ? "expired" : "already";
        res.redirect(302, buildRespondRedirectUrl(result));
        return;
      }
    }
    throw err;
  }
});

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
