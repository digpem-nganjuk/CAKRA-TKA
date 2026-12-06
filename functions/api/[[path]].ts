import { createApp } from "../../api-core/src/app.ts";
import type { EnvConfig } from "../../api-core/src/types.ts";

interface CloudflarePagesContext {
  request: Request;
  env: Record<string, string | undefined>;
}

export const onRequest = async (context: CloudflarePagesContext): Promise<Response> => {
  const app = createApp((): EnvConfig => ({
    SUPABASE_URL: context.env.SUPABASE_URL || "",
    SUPABASE_ANON_KEY: context.env.SUPABASE_ANON_KEY || "",
    SUPABASE_SERVICE_ROLE_KEY: context.env.SUPABASE_SERVICE_ROLE_KEY || "",
    INTERNAL_EMAIL_DOMAIN: context.env.INTERNAL_EMAIL_DOMAIN || "cakra-tka.nganjuk.id",
    ALLOWED_ORIGINS: context.env.ALLOWED_ORIGINS || "*",
    GEMINI_API_KEY: context.env.GEMINI_API_KEY || "",
    GEMINI_MODEL: context.env.GEMINI_MODEL || "gemini-2.0-flash",
  }));

  return app.fetch(context.request);
};
