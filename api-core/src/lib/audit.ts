import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppContext } from "../types.ts";
import { getClientIpFromRequest } from "./rateLimit.ts";

export async function recordAuditLog(
  adminClient: SupabaseClient,
  params: {
    userId: string | null;
    action: string;
    targetNpsn?: string | null;
    details?: Record<string, unknown>;
    c?: AppContext;
  }
): Promise<void> {
  try {
    const ipAddress = params.c ? getClientIpFromRequest(params.c.req.raw) : null;
    await adminClient.from("audit_logs").insert({
      user_id: params.userId,
      action: params.action,
      target_npsn: params.targetNpsn || null,
      details: params.details || {},
      ip_address: ipAddress,
    });
  } catch (err) {
    // Jangan gagalkan request utama hanya karena audit insert gagal, cukup catat warning di server log
    console.warn("[audit_logs] gagal mencatat log:", err);
  }
}
