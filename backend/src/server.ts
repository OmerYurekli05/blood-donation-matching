import { env } from "./config/env.ts";
import { createApp } from "./app.ts";

const app = createApp({ corsOrigin: env.CORS_ORIGIN });

app.listen(env.PORT, () => {
  console.log(`API hazır: http://localhost:${env.PORT}/api/health`);
});
