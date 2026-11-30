import { Router } from "express";
import {
  createRequestSchema,
  updateMatchStatusSchema,
  updateRequestStatusSchema,
  type BloodRequestListResponse,
  type BloodRequestResponse,
  type CreateRequestInput,
  type MatchResponse,
  type MatchesResponse,
  type UpdateRequestStatusInput,
} from "@bdm/shared";
import { requireAuth, requireRole } from "../middleware/auth.ts";
import { validateBody } from "../middleware/validate.ts";
import {
  createRequest,
  getRequest,
  getRequestMatches,
  getMatchRoute,
  listMyRequests,
  markDonated,
  updateRequestStatus,
} from "../services/requests.ts";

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

// GET /requests rotası /requests/:id'den önce gelmelidir (B11).
requestsRouter.get("/requests", async (req, res) => {
  const body: BloodRequestListResponse = {
    requests: await listMyRequests(req.user!.id),
  };
  res.json(body);
});

requestsRouter.get("/requests/:id", async (req, res) => {
  const body: BloodRequestResponse = { request: await getRequest(req.params.id, req.user!.id) };
  res.json(body);
});

requestsRouter.patch(
  "/requests/:id/status",
  validateBody(updateRequestStatusSchema),
  async (req, res) => {
    const input = req.body as UpdateRequestStatusInput;
    const body: BloodRequestResponse = {
      request: await updateRequestStatus(req.params.id as string, req.user!.id, input.status),
    };
    res.json(body);
  },
);

requestsRouter.get("/requests/:id/matches", async (req, res) => {
  const body: MatchesResponse = await getRequestMatches(req.params.id, req.user!.id);
  res.json(body);
});

requestsRouter.get("/requests/:id/matches/:matchId/route", async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  res.json(await getMatchRoute(req.params.id, req.params.matchId, req.user!.id));
});

// Bağışçı hastaneye gidip bağış yaptığında talep sahibi "donated" olarak işaretler (M8).
requestsRouter.patch(
  "/requests/:id/matches/:matchId",
  validateBody(updateMatchStatusSchema),
  async (req, res) => {
    const requestId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const matchId = Array.isArray(req.params.matchId) ? req.params.matchId[0] : req.params.matchId;
    const body: MatchResponse = {
      match: await markDonated(requestId, matchId, req.user!.id),
    };
    res.json(body);
  },
);
