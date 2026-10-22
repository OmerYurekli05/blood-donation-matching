import { Router } from "express";
import {
  createRequestSchema,
  type BloodRequestResponse,
  type CreateRequestInput,
  type MatchesResponse,
} from "@bdm/shared";
import { validateBody } from "../middleware/validate.ts";
import { createRequest, getRequest, getRequestMatches } from "../services/requests.ts";

// Vizede giriş yok: bu uçlar token istemez, 401/403 dönmez (docs/API.md).
export const requestsRouter = Router();

requestsRouter.post("/requests", validateBody(createRequestSchema), async (req, res) => {
  const body: BloodRequestResponse = {
    request: await createRequest(req.body as CreateRequestInput),
  };
  res.status(201).json(body);
});

requestsRouter.get("/requests/:id", async (req, res) => {
  const body: BloodRequestResponse = { request: await getRequest(req.params.id) };
  res.json(body);
});

requestsRouter.get("/requests/:id/matches", async (req, res) => {
  const body: MatchesResponse = await getRequestMatches(req.params.id);
  res.json(body);
});
