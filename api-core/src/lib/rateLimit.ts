import type { MiddlewareHandler } from "hono";
import type { AppVariables } from "../types.ts";

interface BucketEntry {
  timestamps: number[];
}

const stores = new Map<string, Map<string, BucketEntry>>();

export function getClientIpFromRequest(req: Request): string {
  const cf = req.headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "unknown";
}

/**
 * Sliding-window rate limiter berbasis Web Standard APIs (kompatibel Vercel, Netlify, Cloudflare, Node).
 */
export function createRateLimiter(options: {
  name: string;
  windowMs: number;
  max: number;
  message?: string;
}): MiddlewareHandler<{ Variables: AppVariables }> {
  if (!stores.has(options.name)) {
    stores.set(options.name, new Map());
  }
  const bucketMap = stores.get(options.name)!;

  return async (c, next) => {
    const ip = getClientIpFromRequest(c.req.raw);
    const now = Date.now();
    const cutoff = now - options.windowMs;

    // Pembersihan ringan jika map membesar
    if (bucketMap.size > 5000) {
      for (const [key, entry] of bucketMap.entries()) {
        const active = entry.timestamps.filter((t) => t > cutoff);
        if (active.length === 0) bucketMap.delete(key);
        else entry.timestamps = active;
      }
    }

    const entry = bucketMap.get(ip) || { timestamps: [] };
    entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

    if (entry.timestamps.length >= options.max) {
      const oldest = entry.timestamps[0] || now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
      c.header("Retry-After", String(retryAfterSec));
      return c.json(
        {
          error:
            options.message ||
            "Terlalu banyak permintaan. Silakan tunggu beberapa saat sebelum mencoba lagi.",
          retryAfterSeconds: retryAfterSec,
        },
        429
      );
    }

    entry.timestamps.push(now);
    bucketMap.set(ip, entry);
    await next();
  };
}
