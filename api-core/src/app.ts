import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import type { AppVariables, EnvConfig } from "./types.ts";
import { createAuthRoutes } from "./routes/auth.ts";
import { createRecordRoutes } from "./routes/records.ts";
import { createAnalyzeRoutes } from "./routes/analyze.ts";
import { createSchoolRoutes } from "./routes/schools.ts";
import { createAdminRoutes } from "./routes/admin.ts";

export function createApp(resolveEnv: () => EnvConfig): Hono<{ Variables: AppVariables }> {
  const app = new Hono<{ Variables: AppVariables }>();

  // Inject environment configuration per request (portabel untuk Vercel, Netlify, Cloudflare, Node)
  app.use("*", async (c, next) => {
    c.set("env", resolveEnv());
    await next();
  });

  app.use("*", secureHeaders());

  app.use(
    "/api/*",
    cors({
      origin: (origin, c) => {
        const env = c.get("env");
        const allowedRaw = (env.ALLOWED_ORIGINS || "*").trim();
        if (allowedRaw === "*" || !origin) return origin || "*";
        const allowedList = allowedRaw.split(",").map((s: string) => s.trim());
        return allowedList.includes(origin) ? origin : "";
      },
      allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowHeaders: ["Content-Type", "Authorization"],
      maxAge: 86400,
    })
  );

  app.get("/api/health", (c) => {
    return c.json({
      status: "ok",
      service: "cakra-tka-api",
      timestamp: new Date().toISOString(),
    });
  });

  app.route("/api/auth", createAuthRoutes());
  app.route("/api/records", createRecordRoutes());
  app.route("/api/analyze", createAnalyzeRoutes());
  app.route("/api/schools", createSchoolRoutes());
  app.route("/api/admin", createAdminRoutes());

  app.notFound((c) => {
    return c.json({ error: "Endpoint API tidak ditemukan." }, 404);
  });

  app.onError((err, c) => {
    console.error("[API Unhandled Error]", err);
    return c.json(
      { error: "Terjadi kesalahan internal pada server CAKRA-TKA." },
      500
    );
  });

  return app;
}

export function envFromProcess(): EnvConfig {
  return {
    SUPABASE_URL: process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    SUPABASE_ANON_KEY:
      process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
    INTERNAL_EMAIL_DOMAIN: process.env.INTERNAL_EMAIL_DOMAIN || "cakra-tka.nganjuk.id",
    ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || "*",
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
    GEMINI_MODEL: process.env.GEMINI_MODEL || "gemini-2.0-flash",
  };
}
