import { Router } from "express";
import {
  createRequestSchema,
  type BloodRequestResponse,
  type CreateRequestInput,
  type MatchesResponse,
} from "@bdm/shared";
import { requireAuth, requireRole } from "../middleware/auth.ts";
import { validateBody } from "../middleware/validate.ts";
import { createRequest, getRequest, getRequestMatches } from "../services/requests.ts";

// Talep uçları yalnızca giriş yapmış "requester" içindir (B4): token yoksa 401, rol yetmiyorsa 403.
// Koruma /requests altındaki bütün uçlarda gövde doğrulamasından önce çalışır; tokensiz hatalı gövde de 401 döner.
// Talebin oturumdaki kullanıcıya yazılması ve başkasının talebinde 404 kuralı (B10).
export const requestsRouter = Router();

requestsRouter.use("/requests", requireAuth, requireRole("requester"));

requestsRouter.post("/requests", validateBody(createRequestSchema), async (req, res) => {
  const body: BloodRequestResponse = {
    request: await createRequest(req.body as CreateRequestInput, req.user!.id),
  };
  res.status(201).json(body);
});

requestsRouter.get("/requests/:id", async (req, res) => {
  const body: BloodRequestResponse = { request: await getRequest(req.params.id, req.user!.id) };
  res.json(body);
});

requestsRouter.get("/requests/:id/matches", async (req, res) => {
  const body: MatchesResponse = await getRequestMatches(req.params.id, req.user!.id);
  res.json(body);
});
