import { Hono } from "hono";
import type { AppVariables } from "../types.ts";
import { getSupabaseAdmin } from "../lib/supabase.ts";
import {
  academicYearSchema,
  adminResetPasswordSchema,
  adminStatusSchema,
} from "../lib/validators.ts";
import { recordAuditLog } from "../lib/audit.ts";
import { requireAuth, requireRole } from "../middleware/auth.ts";
import {
  BIND_STRUCTURE,
  MTK_STRUCTURE,
  calculateSubjectStats,
  getLowestIndicators,
} from "../../../shared/masterData.ts";

export function createAdminRoutes(): Hono<{ Variables: AppVariables }> {
  const router = new Hono<{ Variables: AppVariables }>();
  router.use("*", requireAuth);
  router.use("*", requireRole("admin"));

  // GET /api/admin/users?page=1&limit=20&role=ALL&kecamatan=ALL&search=
  router.get("/users", async (c) => {
    const env = c.get("env");
    const adminClient = getSupabaseAdmin(env);

    const page = Math.max(1, Number(c.req.query("page") || 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(c.req.query("limit") || 20) || 20));
    const role = (c.req.query("role") || "ALL").trim();
    const kecamatan = (c.req.query("kecamatan") || "ALL").trim();
    const search = (c.req.query("search") || "").trim();

    let query = adminClient
      .from("profiles")
      .select("id, username, full_name, role, kecamatan, is_active, created_at", {
        count: "exact",
      })
      .order("created_at", { ascending: false });

    if (role !== "ALL" && ["lembaga", "pengawas", "admin"].includes(role)) {
      query = query.eq("role", role);
    }
    if (kecamatan !== "ALL") {
      query = query.eq("kecamatan", kecamatan);
    }
    if (search) {
      const safe = search.replace(/[%_,()]/g, "");
      if (safe) {
        query = query.or(`username.ilike.%${safe}%,full_name.ilike.%${safe}%`);
      }
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data, count, error } = await query;
    if (error) {
      return c.json({ error: "Gagal memuat daftar akun pengguna." }, 500);
    }

    const total = count || 0;
    return c.json({
      users: (data || []).map((u) => ({
        id: u.id,
        username: u.username,
        fullName: u.full_name,
        role: u.role,
        kecamatan: u.kecamatan,
        isActive: Boolean(u.is_active),
        createdAt: u.created_at,
      })),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  });

  // POST /api/admin/users/:id/reset-password
  router.post("/users/:id/reset-password", async (c) => {
    const targetUserId = c.req.param("id").trim();
    const profile = c.get("profile");
    const env = c.get("env");
    const adminClient = getSupabaseAdmin(env);

    const body = await c.req.json().catch(() => null);
    const parsed = adminResetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message || "Password baru tidak valid." },
        400
      );
    }

    const { data: targetProfile } = await adminClient
      .from("profiles")
      .select("id, username, role")
      .eq("id", targetUserId)
      .maybeSingle();

    if (!targetProfile) {
      return c.json({ error: "Akun pengguna tidak ditemukan." }, 404);
    }

    const { error: updateErr } = await adminClient.auth.admin.updateUserById(targetUserId, {
      password: parsed.data.newPassword,
    });

    if (updateErr) {
      return c.json({ error: "Gagal mereset kata sandi pengguna." }, 500);
    }

    await recordAuditLog(adminClient, {
      userId: profile.id,
      action: "ADMIN_RESET_PASSWORD",
      targetNpsn: targetProfile.role === "lembaga" ? targetProfile.username : null,
      details: { targetUserId, targetUsername: targetProfile.username },
      c,
    });

    return c.json({
      message: `Kata sandi untuk akun ${targetProfile.username} berhasil direset.`,
    });
  });

  // PATCH /api/admin/users/:id/status
  router.patch("/users/:id/status", async (c) => {
    const targetUserId = c.req.param("id").trim();
    const profile = c.get("profile");
    const env = c.get("env");
    const adminClient = getSupabaseAdmin(env);

    if (targetUserId === profile.id) {
      return c.json(
        { error: "Administrator tidak dapat menonaktifkan akunnya sendiri." },
        400
      );
    }

    const body = await c.req.json().catch(() => null);
    const parsed = adminStatusSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "Status aktif tidak valid." }, 400);
    }

    const { data: updated, error } = await adminClient
      .from("profiles")
      .update({ is_active: parsed.data.isActive })
      .eq("id", targetUserId)
      .select("id, username, role, is_active")
      .maybeSingle();

    if (error || !updated) {
      return c.json({ error: "Gagal memperbarui status akun." }, 500);
    }

    await recordAuditLog(adminClient, {
      userId: profile.id,
      action: "ADMIN_UPDATE_USER_STATUS",
      targetNpsn: updated.role === "lembaga" ? updated.username : null,
      details: { targetUserId, targetUsername: updated.username, isActive: updated.is_active },
      c,
    });

    return c.json({
      message: `Akun ${updated.username} berhasil ${updated.is_active ? "diaktifkan" : "dinonaktifkan"}.`,
      isActive: updated.is_active,
    });
  });

  // GET /api/admin/export-rekap?year=2026/2027&kecamatan=ALL
  router.get("/export-rekap", async (c) => {
    const env = c.get("env");
    const adminClient = getSupabaseAdmin(env);

    const yearParsed = academicYearSchema.safeParse(c.req.query("year") || "2026/2027");
    if (!yearParsed.success) {
      return c.json({ error: "Tahun ajaran tidak valid." }, 400);
    }
    const academicYear = yearParsed.data;
    const kecamatan = (c.req.query("kecamatan") || "ALL").trim();

    let schoolQuery = adminClient
      .from("schools")
      .select("npsn, school_name, kecamatan")
      .order("kecamatan", { ascending: true })
      .order("school_name", { ascending: true });

    if (kecamatan !== "ALL") {
      schoolQuery = schoolQuery.eq("kecamatan", kecamatan);
    }

    const { data: schools, error: schErr } = await schoolQuery;
    if (schErr) {
      return c.json({ error: "Gagal mengekspor data sekolah." }, 500);
    }

    const { data: records } = await adminClient
      .from("tka_records")
      .select("id, npsn, scores_bind, scores_mtk, kktp_bind, kktp_mtk, supervisor_notes, updated_at")
      .eq("academic_year", academicYear);

    const { data: checklists } = await adminClient
      .from("action_checklists")
      .select("record_id, is_done");

    const checklistMap = new Map<string, { done: number; total: number }>();
    for (const cItem of checklists || []) {
      const s = checklistMap.get(cItem.record_id) || { done: 0, total: 0 };
      s.total += 1;
      if (cItem.is_done) s.done += 1;
      checklistMap.set(cItem.record_id, s);
    }

    const recMap = new Map((records || []).map((r) => [r.npsn, r]));

    const rows = (schools || []).map((s) => {
      const rec = recMap.get(s.npsn);
      const scoresBind = (rec?.scores_bind as Record<string, number | "">) || {};
      const scoresMtk = (rec?.scores_mtk as Record<string, number | "">) || {};
      const bStats = calculateSubjectStats(BIND_STRUCTURE, scoresBind);
      const mStats = calculateSubjectStats(MTK_STRUCTURE, scoresMtk);
      const lowest = rec ? getLowestIndicators(scoresBind, scoresMtk, 1)[0] || null : null;
      const chk = rec ? checklistMap.get(rec.id) || { done: 0, total: 0 } : { done: 0, total: 0 };

      return {
        npsn: s.npsn,
        schoolName: s.school_name,
        kecamatan: s.kecamatan,
        academicYear,
        avgBind: Number(bStats.overallAvg.toFixed(2)),
        avgMtk: Number(mStats.overallAvg.toFixed(2)),
        kktpBind: rec ? Number(rec.kktp_bind) : 70,
        kktpMtk: rec ? Number(rec.kktp_mtk) : 70,
        lowestIndicator: lowest ? `${lowest.subject} #${lowest.indNo} (${lowest.score.toFixed(1)})` : "-",
        checklistDone: chk.done,
        checklistTotal: chk.total,
        checklistPct: chk.total > 0 ? Math.round((chk.done / chk.total) * 100) : 0,
        supervisorNotes: rec?.supervisor_notes || "",
        updatedAt: rec?.updated_at || "",
      };
    });

    await recordAuditLog(adminClient, {
      userId: c.get("profile").id,
      action: "ADMIN_EXPORT_REKAP_KABUPATEN",
      details: { academicYear, kecamatan, totalSchools: rows.length },
      c,
    });

    return c.json({ academicYear, rows });
  });

  // GET /api/admin/audit-logs?page=1&limit=25
  router.get("/audit-logs", async (c) => {
    const env = c.get("env");
    const adminClient = getSupabaseAdmin(env);

    const page = Math.max(1, Number(c.req.query("page") || 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(c.req.query("limit") || 25) || 25));
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, count, error } = await adminClient
      .from("audit_logs")
      .select("id, user_id, action, target_npsn, details, ip_address, created_at", {
        count: "exact",
      })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) {
      return c.json({ error: "Gagal memuat audit logs." }, 500);
    }

    const userIds = Array.from(
      new Set((data || []).map((d) => d.user_id).filter((id): id is string => Boolean(id)))
    );

    const userMap = new Map<string, { username: string; fullName: string; role: string }>();
    if (userIds.length > 0) {
      const { data: profiles } = await adminClient
        .from("profiles")
        .select("id, username, full_name, role")
        .in("id", userIds);
      for (const p of profiles || []) {
        userMap.set(p.id, { username: p.username, fullName: p.full_name, role: p.role });
      }
    }

    const total = count || 0;
    return c.json({
      logs: (data || []).map((log) => {
        const actor = log.user_id ? userMap.get(log.user_id) : undefined;
        return {
          id: log.id,
          actorUsername: actor?.username || "-",
          actorName: actor?.fullName || "Sistem",
          actorRole: actor?.role || "-",
          action: log.action,
          targetNpsn: log.target_npsn || "-",
          details: log.details,
          ipAddress: log.ip_address || "-",
          createdAt: log.created_at,
        };
      }),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  });

  return router;
}
