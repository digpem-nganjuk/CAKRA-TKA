import type { MiddlewareHandler } from "hono";
import type { AppVariables, ProfileRow, UserRole } from "../types.ts";
import { getSupabaseAdmin, getSupabaseUserClient } from "../lib/supabase.ts";

export const requireAuth: MiddlewareHandler<{ Variables: AppVariables }> = async (c, next) => {
  const authHeader = c.req.header("Authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return c.json({ error: "Sesi autentikasi tidak ditemukan. Silakan masuk kembali." }, 401);
  }

  const token = match[1].trim();
  const env = c.get("env");

  try {
    const userClient = getSupabaseUserClient(env, token);
    const { data: userData, error: userErr } = await userClient.auth.getUser(token);
    if (userErr || !userData?.user) {
      return c.json({ error: "Token tidak valid atau telah kedaluwarsa." }, 401);
    }

    const adminClient = getSupabaseAdmin(env);
    const { data: profile, error: profErr } = await adminClient
      .from("profiles")
      .select("id, username, full_name, role, kecamatan, assignment_kecamatan, is_active, created_at")
      .eq("id", userData.user.id)
      .single();

    if (profErr || !profile) {
      return c.json({ error: "Profil pengguna tidak ditemukan di sistem." }, 403);
    }

    if (!profile.is_active) {
      return c.json(
        { error: "Akun Anda sedang dinonaktifkan oleh Administrator Bidang SD." },
        403
      );
    }

    c.set("profile", profile as ProfileRow);
    c.set("accessToken", token);
    await next();
  } catch (err) {
    console.error("[requireAuth] error:", err);
    return c.json({ error: "Gagal memverifikasi sesi pengguna." }, 500);
  }
};

export function requireRole(
  ...allowedRoles: UserRole[]
): MiddlewareHandler<{ Variables: AppVariables }> {
  return async (c, next) => {
    const profile = c.get("profile");
    if (!profile || !allowedRoles.includes(profile.role)) {
      return c.json(
        { error: "Akses ditolak: peran akun Anda tidak memiliki izin untuk operasi ini." },
        403
      );
    }
    await next();
  };
}
