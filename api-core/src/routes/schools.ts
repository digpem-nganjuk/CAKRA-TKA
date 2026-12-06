import { Hono } from "hono";
import type { AppVariables } from "../types.ts";
import { getSupabaseAdmin, getSupabaseUserClient } from "../lib/supabase.ts";
import { academicYearSchema, supervisorAssignmentSchema } from "../lib/validators.ts";
import { recordAuditLog } from "../lib/audit.ts";
import { requireAuth, requireRole } from "../middleware/auth.ts";
import {
  BIND_STRUCTURE,
  MTK_STRUCTURE,
  calculateSubjectStats,
  getLowestIndicators,
} from "../../../shared/masterData.ts";

export function createSchoolRoutes(): Hono<{ Variables: AppVariables }> {
  const router = new Hono<{ Variables: AppVariables }>();
  router.use("*", requireAuth);
  router.use("*", requireRole("pengawas", "admin"));

  // GET /api/schools/list?kecamatan=ALL&mode=monitored|assignable
  router.get("/list", async (c) => {
    const profile = c.get("profile");
    const env = c.get("env");
    const userClient = getSupabaseUserClient(env, c.get("accessToken"));
    const adminClient = getSupabaseAdmin(env);

    const kecamatan = (c.req.query("kecamatan") || "ALL").trim();
    const mode = (c.req.query("mode") || "monitored").trim();

    if (profile.role === "pengawas" && mode === "assignable") {
      if (!kecamatan || kecamatan === "ALL") {
        return c.json({ schools: [] });
      }
      const { data: schools, error } = await userClient
        .from("schools")
        .select("npsn, school_name, kecamatan")
        .eq("kecamatan", kecamatan)
        .order("school_name", { ascending: true });

      if (error) {
        return c.json({ error: "Gagal mengambil daftar sekolah kecamatan." }, 500);
      }
      return c.json({
        schools: (schools || []).map((s) => ({
          npsn: s.npsn,
          schoolName: s.school_name,
          kecamatan: s.kecamatan,
        })),
      });
    }

    if (profile.role === "pengawas") {
      const { data: assignments } = await adminClient
        .from("supervisor_assignments")
        .select("school_npsn")
        .eq("supervisor_id", profile.id);

      const assignedNpsns = (assignments || []).map((a) => a.school_npsn);
      if (assignedNpsns.length === 0) {
        return c.json({ schools: [] });
      }

      let query = userClient
        .from("schools")
        .select("npsn, school_name, kecamatan")
        .in("npsn", assignedNpsns)
        .order("school_name", { ascending: true });

      if (kecamatan && kecamatan !== "ALL") {
        query = query.eq("kecamatan", kecamatan);
      }

      const { data: schools, error } = await query;
      if (error) return c.json({ error: "Gagal memuat sekolah binaan." }, 500);

      return c.json({
        schools: (schools || []).map((s) => ({
          npsn: s.npsn,
          schoolName: s.school_name,
          kecamatan: s.kecamatan,
        })),
      });
    }

    // Admin
    let query = userClient
      .from("schools")
      .select("npsn, school_name, kecamatan")
      .order("school_name", { ascending: true })
      .limit(1000);

    if (kecamatan && kecamatan !== "ALL") {
      query = query.eq("kecamatan", kecamatan);
    }

    const { data: schools, error } = await query;
    if (error) return c.json({ error: "Gagal memuat daftar satuan pendidikan." }, 500);

    return c.json({
      schools: (schools || []).map((s) => ({
        npsn: s.npsn,
        schoolName: s.school_name,
        kecamatan: s.kecamatan,
      })),
    });
  });

  // GET /api/schools/rekap?page=1&limit=15&search=&kecamatan=ALL&year=2026/2027
  router.get("/rekap", async (c) => {
    const profile = c.get("profile");
    const env = c.get("env");
    const userClient = getSupabaseUserClient(env, c.get("accessToken"));
    const adminClient = getSupabaseAdmin(env);

    const page = Math.max(1, Number(c.req.query("page") || 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(c.req.query("limit") || 15) || 15));
    const search = (c.req.query("search") || "").trim();
    const kecamatan = (c.req.query("kecamatan") || "ALL").trim();
    const yearParsed = academicYearSchema.safeParse(c.req.query("year") || "2026/2027");
    if (!yearParsed.success) {
      return c.json({ error: "Tahun ajaran tidak valid." }, 400);
    }
    const academicYear = yearParsed.data;

    let assignedNpsns: string[] | null = null;
    if (profile.role === "pengawas") {
      const { data: assignments } = await adminClient
        .from("supervisor_assignments")
        .select("school_npsn")
        .eq("supervisor_id", profile.id);
      assignedNpsns = (assignments || []).map((a) => a.school_npsn);

      if (assignedNpsns.length === 0) {
        return c.json({
          items: [],
          total: 0,
          page,
          limit,
          totalPages: 1,
        });
      }
    }

    let schoolsQuery = userClient
      .from("schools")
      .select("npsn, school_name, kecamatan", { count: "exact" })
      .order("school_name", { ascending: true });

    if (assignedNpsns !== null) {
      schoolsQuery = schoolsQuery.in("npsn", assignedNpsns);
    }
    if (kecamatan && kecamatan !== "ALL") {
      schoolsQuery = schoolsQuery.eq("kecamatan", kecamatan);
    }
    if (search) {
      const safeSearch = search.replace(/[%_,()]/g, "");
      if (safeSearch) {
        schoolsQuery = schoolsQuery.or(
          `npsn.ilike.%${safeSearch}%,school_name.ilike.%${safeSearch}%`
        );
      }
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;
    schoolsQuery = schoolsQuery.range(from, to);

    const { data: pagedSchools, count, error: schoolsErr } = await schoolsQuery;
    if (schoolsErr) {
      return c.json({ error: "Gagal mengambil data rekap sekolah." }, 500);
    }

    const schoolsList = pagedSchools || [];
    const npsns = schoolsList.map((s) => s.npsn);

    const recordsByNpsn = new Map<
      string,
      {
        id: string;
        scores_bind: Record<string, number | "">;
        scores_mtk: Record<string, number | "">;
        kktp_bind: number;
        kktp_mtk: number;
        updated_at: string;
      }
    >();
    const checklistStatsByRecord = new Map<string, { done: number; total: number }>();

    if (npsns.length > 0) {
      const { data: records } = await userClient
        .from("tka_records")
        .select("id, npsn, scores_bind, scores_mtk, kktp_bind, kktp_mtk, updated_at")
        .eq("academic_year", academicYear)
        .in("npsn", npsns);

      const recordIds: string[] = [];
      for (const r of records || []) {
        recordsByNpsn.set(r.npsn, {
          id: r.id,
          scores_bind: (r.scores_bind as Record<string, number | "">) || {},
          scores_mtk: (r.scores_mtk as Record<string, number | "">) || {},
          kktp_bind: Number(r.kktp_bind),
          kktp_mtk: Number(r.kktp_mtk),
          updated_at: r.updated_at,
        });
        recordIds.push(r.id);
      }

      if (recordIds.length > 0) {
        const { data: checklists } = await userClient
          .from("action_checklists")
          .select("record_id, is_done")
          .in("record_id", recordIds);

        for (const cItem of checklists || []) {
          const stat = checklistStatsByRecord.get(cItem.record_id) || { done: 0, total: 0 };
          stat.total += 1;
          if (cItem.is_done) stat.done += 1;
          checklistStatsByRecord.set(cItem.record_id, stat);
        }
      }
    }

    const items = schoolsList.map((s) => {
      const rec = recordsByNpsn.get(s.npsn);
      const bAvg = rec ? calculateSubjectStats(BIND_STRUCTURE, rec.scores_bind).overallAvg : 0;
      const mAvg = rec ? calculateSubjectStats(MTK_STRUCTURE, rec.scores_mtk).overallAvg : 0;
      const lowest = rec ? getLowestIndicators(rec.scores_bind, rec.scores_mtk, 1)[0] || null : null;
      const chk = rec ? checklistStatsByRecord.get(rec.id) || { done: 0, total: 0 } : { done: 0, total: 0 };
      const pct = chk.total > 0 ? Math.round((chk.done / chk.total) * 100) : 0;

      return {
        npsn: s.npsn,
        schoolName: s.school_name,
        kecamatan: s.kecamatan,
        avgBind: Number(bAvg.toFixed(1)),
        avgMtk: Number(mAvg.toFixed(1)),
        lowestIndicator: lowest
          ? {
              subject: lowest.subject,
              indNo: lowest.indNo,
              score: lowest.score,
            }
          : null,
        checklistDone: chk.done,
        checklistTotal: chk.total,
        checklistPct: pct,
        updatedAt: rec?.updated_at || null,
      };
    });

    const total = count || 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return c.json({
      items,
      total,
      page,
      limit,
      totalPages,
    });
  });

  // GET /api/schools/assignments
  router.get("/assignments", requireRole("pengawas"), async (c) => {
    const profile = c.get("profile");
    const env = c.get("env");
    const adminClient = getSupabaseAdmin(env);

    const { data, error } = await adminClient
      .from("supervisor_assignments")
      .select("school_npsn, kecamatan")
      .eq("supervisor_id", profile.id);

    if (error) {
      return c.json({ error: "Gagal mengambil daftar lembaga binaan." }, 500);
    }

    return c.json({
      assignmentKecamatan: profile.assignment_kecamatan || profile.kecamatan,
      assignedSchools: (data || []).map((d) => ({
        npsn: d.school_npsn,
        kecamatan: d.kecamatan,
      })),
    });
  });

  // PUT /api/schools/assignments
  router.put("/assignments", requireRole("pengawas"), async (c) => {
    const profile = c.get("profile");
    const env = c.get("env");
    const adminClient = getSupabaseAdmin(env);

    const body = await c.req.json().catch(() => null);
    const parsed = supervisorAssignmentSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message || "Data lembaga binaan tidak valid." },
        400
      );
    }

    const { kecamatan, schoolNpsns } = parsed.data;

    // Verifikasi bahwa semua NPSN memang berasal dari kecamatan yang dipilih
    let validNpsns: string[] = [];
    if (schoolNpsns.length > 0) {
      const { data: validSchools, error: valErr } = await adminClient
        .from("schools")
        .select("npsn")
        .eq("kecamatan", kecamatan)
        .in("npsn", schoolNpsns);

      if (valErr) {
        return c.json({ error: "Gagal memverifikasi daftar NPSN." }, 500);
      }
      validNpsns = (validSchools || []).map((s) => s.npsn);
    }

    // Hapus penugasan lama di kecamatan ini (pertahankan kecamatan lain jika ada), lalu sisipkan yang baru
    await adminClient
      .from("supervisor_assignments")
      .delete()
      .eq("supervisor_id", profile.id)
      .eq("kecamatan", kecamatan);

    if (validNpsns.length > 0) {
      const { error: insErr } = await adminClient.from("supervisor_assignments").insert(
        validNpsns.map((npsn) => ({
          supervisor_id: profile.id,
          school_npsn: npsn,
          kecamatan,
        }))
      );
      if (insErr) {
        return c.json({ error: "Gagal menyimpan penugasan sekolah binaan." }, 500);
      }
    }

    await adminClient
      .from("profiles")
      .update({ assignment_kecamatan: kecamatan })
      .eq("id", profile.id);

    await recordAuditLog(adminClient, {
      userId: profile.id,
      action: "UPDATE_SUPERVISOR_ASSIGNMENTS",
      details: { kecamatan, count: validNpsns.length },
      c,
    });

    const { data: allAssigned } = await adminClient
      .from("supervisor_assignments")
      .select("school_npsn, kecamatan")
      .eq("supervisor_id", profile.id);

    return c.json({
      message: "Daftar lembaga binaan berhasil disimpan.",
      assignmentKecamatan: kecamatan,
      assignedSchools: (allAssigned || []).map((d) => ({
        npsn: d.school_npsn,
        kecamatan: d.kecamatan,
      })),
    });
  });

  return router;
}
