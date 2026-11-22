import { Router } from "express";
import {
  updateAvailabilitySchema,
  updateDonorProfileSchema,
  type DonorMatchesResponse,
  type MeResponse,
  type UpdateAvailabilityInput,
  type UpdateDonorProfileInput,
} from "@bdm/shared";
import { requireAuth, requireRole } from "../middleware/auth.ts";
import { validateBody } from "../middleware/validate.ts";
import {
  getMyMatches,
  getMyProfile,
  setAvailability,
  updateMyProfile,
} from "../services/donors.ts";

// Bağışçı paneli uçları yalnızca giriş yapmış "donor" içindir (B5): token yoksa 401, rol yetmiyorsa 403.
// Koruma /donors altındaki bütün uçlarda gövde doğrulamasından önce çalışır; tokensiz hatalı gövde de 401 döner.
export const donorsRouter = Router();

donorsRouter.use("/donors", requireAuth, requireRole("donor"));

donorsRouter.get("/donors/me", async (req, res) => {
  const body: MeResponse = await getMyProfile(req.user!.id);
  res.json(body);
});

donorsRouter.put("/donors/me", validateBody(updateDonorProfileSchema), async (req, res) => {
  const body: MeResponse = await updateMyProfile(req.user!.id, req.body as UpdateDonorProfileInput);
  res.json(body);
});

donorsRouter.patch(
  "/donors/me/availability",
  validateBody(updateAvailabilitySchema),
  async (req, res) => {
    const { isAvailable } = req.body as UpdateAvailabilityInput;
    const body: MeResponse = await setAvailability(req.user!.id, isAvailable);
    res.json(body);
  },
);

donorsRouter.get("/donors/me/matches", async (req, res) => {
  const body: DonorMatchesResponse = await getMyMatches(req.user!.id);
  res.json(body);
});
