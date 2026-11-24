import { Router } from "express";
import {
  adminRequestsQuerySchema,
  adminUsersQuerySchema,
  type AdminRequestDto,
  type AdminStatsDto,
  type AdminUserDto,
  type PaginatedResponse,
} from "@bdm/shared";
import { requireAuth, requireRole } from "../middleware/auth.ts";
import { deleteRequest, getStats, listRequests, listUsers } from "../services/admin.ts";

// Admin paneli uçları (B13). Yalnızca giriş yapmış "admin": token yoksa 401, başka rol 403.
// Sorgu parametreleri (?page=&limit=&role=) shared/ şemalarıyla doğrulanır; hatalıysa 400.
// Express 5'te req.query'ye yazılamadığı için doğrulanmış değer handler içinde ayrı tutulur.
export const adminRouter = Router();

adminRouter.use("/admin", requireAuth, requireRole("admin"));

adminRouter.get("/admin/users", async (req, res) => {
  const query = adminUsersQuerySchema.parse(req.query);
  const body: PaginatedResponse<AdminUserDto> = await listUsers(query);
  res.json(body);
});

adminRouter.get("/admin/requests", async (req, res) => {
  const query = adminRequestsQuerySchema.parse(req.query);
  const body: PaginatedResponse<AdminRequestDto> = await listRequests(query);
  res.json(body);
});

adminRouter.delete("/admin/requests/:id", async (req, res) => {
  await deleteRequest(req.params.id);
  res.status(204).end();
});

adminRouter.get("/admin/stats", async (_req, res) => {
  const body: AdminStatsDto = await getStats();
  res.json(body);
});
