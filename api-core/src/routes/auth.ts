import { Hono } from "hono";
import type { AppVariables } from "../types.ts";
import {
  getSupabaseAdmin,
  getSupabaseAnon,
  normalizeUsername,
  usernameToInternalEmail,
} from "../lib/supabase.ts";
import { loginSchema, registerSchema } from "../lib/validators.ts";
import { createRateLimiter } from "../lib/rateLimit.ts";
import { recordAuditLog } from "../lib/audit.ts";
import { requireAuth } from "../middleware/auth.ts";

export function createAuthRoutes(): Hono<{ Variables: AppVariables }> {
  const router = new Hono<{ Variables: AppVariables }>();

  const loginLimiter = createRateLimiter({
    name: "auth-login",
    windowMs: 60_000,
    max: 12,
    message: "Terlalu banyak percobaan login. Silakan coba lagi dalam 1 menit.",
  });

  const registerLimiter = createRateLimiter({
    name: "auth-register",
    windowMs: 60_000,
    max: 6,
    message: "Terlalu banyak percobaan registrasi dari IP ini. Silakan tunggu 1 menit.",
  });

  router.post("/login", loginLimiter, async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message || "Data login tidak valid." },
        400
      );
    }

    const env = c.get("env");
    const username = normalizeUsername(parsed.data.username);
    const email = usernameToInternalEmail(username, env);

    const anonClient = getSupabaseAnon(env);
    const { data: authData, error: authErr } = await anonClient.auth.signInWithPassword({
      email,
      password: parsed.data.password,
    });

    if (authErr || !authData.session || !authData.user) {
      return c.json(
        { error: "Username (NPSN/NIP) atau Kata Sandi tidak sesuai." },
        401
      );
    }

    const adminClient = getSupabaseAdmin(env);
    const { data: profile, error: profErr } = await adminClient
      .from("profiles")
      .select("id, username, full_name, role, kecamatan, assignment_kecamatan, is_active, created_at")
      .eq("id", authData.user.id)
      .single();

    if (profErr || !profile) {
      return c.json({ error: "Profil pengguna tidak ditemukan." }, 403);
    }

    if (!profile.is_active) {
      return c.json(
        { error: "Akun Anda dinonaktifkan oleh Administrator. Hubungi Bidang SD Kab. Nganjuk." },
        403
      );
    }

    await recordAuditLog(adminClient, {
      userId: profile.id,
      action: "USER_LOGIN",
      targetNpsn: profile.role === "lembaga" ? profile.username : null,
      details: { role: profile.role },
      c,
    });

    return c.json({
      accessToken: authData.session.access_token,
      refreshToken: authData.session.refresh_token,
      expiresAt: authData.session.expires_at,
      user: {
        id: profile.id,
        username: profile.username,
        fullName: profile.full_name,
        role: profile.role,
        kecamatan: profile.kecamatan,
        assignmentKecamatan: profile.assignment_kecamatan,
      },
    });
  });

  router.post("/register", registerLimiter, async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message || "Data registrasi tidak valid." },
        400
      );
    }

    const env = c.get("env");
    const adminClient = getSupabaseAdmin(env);
    const username = normalizeUsername(parsed.data.username);
    const email = usernameToInternalEmail(username, env);
    const { role, fullName, kecamatan, password } = parsed.data;

    // Cek apakah username sudah terdaftar
    const { data: existing } = await adminClient
      .from("profiles")
      .select("id")
      .eq("username", username)
      .maybeSingle();

    if (existing) {
      return c.json(
        { error: "Username / NPSN / NIP sudah terdaftar. Silakan langsung masuk." },
        409
      );
    }

    const { data: createdAuth, error: createErr } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        username,
        full_name: fullName,
        role,
        kecamatan,
      },
    });

    if (createErr || !createdAuth.user) {
      const msg = createErr?.message?.toLowerCase().includes("already")
        ? "Username / NPSN / NIP sudah terdaftar."
        : createErr?.message || "Gagal membuat akun pengguna.";
      return c.json({ error: msg }, 400);
    }

    const userId = createdAuth.user.id;

    const { error: profErr } = await adminClient.from("profiles").insert({
      id: userId,
      username,
      full_name: fullName,
      role,
      kecamatan,
      is_active: true,
    });

    if (profErr) {
      await adminClient.auth.admin.deleteUser(userId);
      return c.json({ error: "Gagal menyimpan profil akun ke database." }, 500);
    }

    if (role === "lembaga") {
      const { error: schoolErr } = await adminClient.from("schools").upsert(
        {
          npsn: username,
          school_name: fullName,
          kecamatan,
        },
        { onConflict: "npsn" }
      );

      if (schoolErr) {
        await adminClient.auth.admin.deleteUser(userId);
        return c.json({ error: "Gagal mendaftarkan data satuan pendidikan." }, 500);
      }

      await adminClient.from("tka_records").upsert(
        {
          npsn: username,
          academic_year: "2026/2027",
          scores_bind: {},
          scores_mtk: {},
          kktp_bind: 70,
          kktp_mtk: 70,
          supervisor_notes: "",
        },
        { onConflict: "npsn,academic_year" }
      );
    }

    await recordAuditLog(adminClient, {
      userId,
      action: "USER_REGISTER",
      targetNpsn: role === "lembaga" ? username : null,
      details: { role, kecamatan },
      c,
    });

    return c.json(
      {
        message: "Registrasi akun berhasil. Silakan masuk menggunakan NPSN/NIP Anda.",
        username,
        role,
      },
      201
    );
  });

  router.post("/refresh", async (c) => {
    const body = await c.req.json().catch(() => null);
    const refreshToken = typeof body?.refreshToken === "string" ? body.refreshToken.trim() : "";
    if (!refreshToken) {
      return c.json({ error: "Refresh token diperlukan." }, 400);
    }

    const env = c.get("env");
    const anonClient = getSupabaseAnon(env);
    const { data, error } = await anonClient.auth.refreshSession({ refresh_token: refreshToken });
    if (error || !data.session) {
      return c.json({ error: "Sesi tidak dapat diperbarui. Silakan login kembali." }, 401);
    }

    return c.json({
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at,
    });
  });

  router.get("/me", requireAuth, async (c) => {
    const profile = c.get("profile");
    return c.json({
      user: {
        id: profile.id,
        username: profile.username,
        fullName: profile.full_name,
        role: profile.role,
        kecamatan: profile.kecamatan,
        assignmentKecamatan: profile.assignment_kecamatan,
      },
    });
  });

  return router;
}
