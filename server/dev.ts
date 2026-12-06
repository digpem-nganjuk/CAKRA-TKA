import "dotenv/config";
import { serve } from "@hono/node-server";
import { createApp, envFromProcess } from "../api-core/src/app.ts";

const port = Number(process.env.PORT || 8787);
const app = createApp(envFromProcess);

console.log(`[CAKRA-TKA API] Menjalankan server lokal di http://localhost:${port}`);
serve({
  fetch: app.fetch,
  port,
});
