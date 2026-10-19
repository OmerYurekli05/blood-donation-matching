import { Router } from "express";
import { registerSchema, type RegisterInput } from "@bdm/shared";
import { validateBody } from "../middleware/validate.ts";
import { register } from "../services/auth.ts";

export const authRouter = Router();

authRouter.post("/auth/register", validateBody(registerSchema), async (req, res) => {
  const body = await register(req.body as RegisterInput);
  res.status(201).json(body);
});
