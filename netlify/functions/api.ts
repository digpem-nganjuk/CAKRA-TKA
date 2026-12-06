import type { Config, Context } from "@netlify/functions";
import { createApp, envFromProcess } from "../../api-core/src/app.ts";

const app = createApp(envFromProcess);

export default async function handler(req: Request, _context: Context): Promise<Response> {
  return app.fetch(req);
}

export const config: Config = {
  path: "/api/*",
};
