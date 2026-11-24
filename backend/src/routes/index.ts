import { Router } from "express";
import { healthRouter } from "./health.ts";
import { adminRouter } from "./admin.ts";
import { authRouter } from "./auth.ts";
import { donorsRouter } from "./donors.ts";
import { requestsRouter } from "./requests.ts";

// Bütün uç noktalar /api altında buradan bağlanır. Yeni router'lar buraya eklenir.
export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use(authRouter);
apiRouter.use(donorsRouter);
apiRouter.use(requestsRouter);
apiRouter.use(adminRouter);
