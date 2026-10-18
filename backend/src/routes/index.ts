import { Router } from "express";
import { healthRouter } from "./health.ts";

// Bütün uç noktalar /api altında buradan bağlanır. Yeni router'lar (auth, requests) buraya eklenir.
export const apiRouter = Router();

apiRouter.use(healthRouter);
