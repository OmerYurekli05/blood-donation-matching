import express from "express";
import cors from "cors";
import { apiRouter } from "./routes/index.ts";
import { errorHandler, notFound } from "./middleware/error-handler.ts";

export interface AppOptions {
  corsOrigin: string;
  // Render gibi bir vekil sunucunun (proxy) arkasında çalışırken true verilir: istemcinin gerçek
  // IP adresi X-Forwarded-For başlığından okunur. Verilmezse bütün istekler vekilin adresinden
  // gelmiş görünür ve giriş/kayıt sınırı (B16) bütün kullanıcılar için tek bir sayaçta birikir.
  trustProxy?: boolean;
}

export function createApp({ corsOrigin, trustProxy = false }: AppOptions) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", trustProxy);
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: "100kb" }));

  app.use("/api", apiRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
