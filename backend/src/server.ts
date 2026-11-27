import { env } from "./config/env.ts";
import { createApp } from "./app.ts";
import { startExpirationJob } from "./services/expiration.ts";

const app = createApp({ corsOrigin: env.CORS_ORIGIN, trustProxy: env.TRUST_PROXY });

// Süresi dolan talepleri kapatan zamanlanmış iş (B17)
startExpirationJob();

app.listen(env.PORT, () => {
  console.log(`API hazır: http://localhost:${env.PORT}/api/health`);
});
