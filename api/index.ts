import { handle } from "hono/vercel";
import { createApp, envFromProcess } from "../api-core/src/app.ts";

export const config = {
  runtime: "nodejs",
};

const app = createApp(envFromProcess);

export default handle(app);
