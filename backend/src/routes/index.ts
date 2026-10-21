import { Router } from "express";
import { healthRouter } from "./health.ts";
import { authRouter } from "./auth.ts";
import { requestsRouter } from "./requests.ts";

// Bütün uç noktalar /api altında buradan bağlanır. Yeni router'lar (auth, requests) buraya eklenir.
export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use(authRouter);
apiRouter.use(requestsRouter);
