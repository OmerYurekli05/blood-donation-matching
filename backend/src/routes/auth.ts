import { Router } from "express";
import { loginSchema, registerSchema, type LoginInput, type RegisterInput } from "@bdm/shared";
import { requireAuth } from "../middleware/auth.ts";
import { createRateLimiter } from "../middleware/rate-limit.ts";
import { validateBody } from "../middleware/validate.ts";
import { getMe, login, register } from "../services/auth.ts";

export const authRouter = Router();

// Kayıt ve giriş uçları için IP başına 15 dakikada en fazla 20 istek (B16).
export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
});

authRouter.post(
  "/auth/register",
  authRateLimiter,
  validateBody(registerSchema),
  async (req, res) => {
    const body = await register(req.body as RegisterInput);
    res.status(201).json(body);
  },
);

authRouter.post("/auth/login", authRateLimiter, validateBody(loginSchema), async (req, res) => {
  const body = await login(req.body as LoginInput);
  res.json(body);
});

authRouter.get("/auth/me", requireAuth, async (req, res) => {
  const body = await getMe(req.user!.id);
  res.json(body);
});
