import express from "express";
import cors from "cors";
import { apiRouter } from "./routes/index.ts";
import { errorHandler, notFound } from "./middleware/error-handler.ts";

export function createApp(options: { corsOrigin: string }) {
  const app = express();
  app.disable("x-powered-by");
  app.use(cors({ origin: options.corsOrigin }));
  app.use(express.json({ limit: "100kb" }));

  app.use("/api", apiRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
