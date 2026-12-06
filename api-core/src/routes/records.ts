import { Hono } from "hono";
import type { AppVariables, ProfileRow } from "../types.ts";
import { getSupabaseAdmin, getSupabaseUserClient } from "../lib/supabase.ts";
import {
  academicYearSchema,
  createChecklistSchema,
  updateChecklistSchema,
  updateNotesSchema,
  upsertRecordSchema,
} from "../lib/validators.ts";
import { recordAuditLog } from "../lib/audit.ts";
import { requireAuth } from "../middleware/auth.ts";

async function canAccessSchool(
  adminClient: ReturnType<typeof getSupabaseAdmin>,
  profile: ProfileRow,
  npsn: string
): Promise<boolean> {
  if (profile.role === "admin") return true;
  if (profile.role === "lembaga") return profile.username === npsn;
  if (profile.role === "pengawas") {
    const { data } = await adminClient
      .from("supervisor_assignments")
      .select("id")
      .eq("supervisor_id", profile.id)
      .eq("school_npsn", npsn)
      .maybeSingle();
    return Boolean(data);
  }
  return false;
}

export function createRecordRoutes(): Hono<{ Variables: AppVariables }> {
  const router = new Hono<{ Variables: AppVariables }>();
  router.use("*", requireAuth);

  // GET /api/records/:npsn?year=2026/2027
  router.get("/:npsn", async (c) => {
    const npsn = c.req.param("npsn").trim();
    const yearRaw = c.req.query("year") || "2026/2027";
    const yearParsed = academicYearSchema.safeParse(yearRaw);
    if (!yearParsed.success) {
      return c.json({ error: "Tahun ajaran tidak valid." }, 400);
    }
    const academicYear = yearParsed.data;

    const env = c.get("env");
    const profile = c.get("profile");
    const token = c.get("accessToken");
    const adminClient = getSupabaseAdmin(env);
    const userClient = getSupabaseUserClient(env, token);

    const allowed = await canAccessSchool(adminClient, profile, npsn);
    if (!allowed) {
      return c.json(
        { error: "Akses ditolak: sekolah ini tidak berada dalam kewenangan Anda." },
        403
      );
    }

    const { data: school, error: schoolErr } = await userClient
      .from("schools")
      .select("npsn, school_name, kecamatan")
      .eq("npsn", npsn)
      .maybeSingle();

    if (schoolErr || !school) {
      return c.json({ error: "Data satuan pendidikan tidak ditemukan." }, 404);
    }

    const { data: record, error: recErr } = await userClient
      .from("tka_records")
      .select(
        "id, npsn, academic_year, scores_bind, scores_mtk, kktp_bind, kktp_mtk, ai_diagnosis, ai_generated_at, ai_provider, supervisor_notes, updated_at"
      )
      .eq("npsn", npsn)
      .eq("academic_year", academicYear)
      .maybeSingle();

    if (recErr) {
      return c.json({ error: "Gagal mengambil data capaian TKA." }, 500);
    }

    let checklist: Array<{
      id: string;
      title: string;
      description: string;
      plannedDate: string;
      isDone: boolean;
      source: "ai" | "manual";
      sortOrder: number;
      updatedAt: string;
    }> = [];

    if (record?.id) {
      const { data: items } = await userClient
        .from("action_checklists")
        .select("id, title, description, planned_date, is_done, source, sort_order, updated_at")
        .eq("record_id", record.id)
        .order("sort_order", { ascending: true })
        .order("updated_at", { ascending: true });

      checklist = (items || []).map((item) => ({
        id: item.id,
        title: item.title,
        description: item.description || "",
        plannedDate: item.planned_date || "",
        isDone: Boolean(item.is_done),
        source: item.source === "ai" ? "ai" : "manual",
        sortOrder: item.sort_order ?? 0,
        updatedAt: item.updated_at,
      }));
    }

    return c.json({
      record: {
        id: record?.id || null,
        npsn: school.npsn,
        schoolName: school.school_name,
        kecamatan: school.kecamatan,
        academicYear,
        scoresBind: (record?.scores_bind as Record<string, number | "">) || {},
        scoresMtk: (record?.scores_mtk as Record<string, number | "">) || {},
        kktpBind: record ? Number(record.kktp_bind) : 70,
        kktpMtk: record ? Number(record.kktp_mtk) : 70,
        aiDiagnosis: record?.ai_diagnosis || null,
        aiGeneratedAt: record?.ai_generated_at || null,
        aiProvider: record?.ai_provider || null,
        supervisorNotes: record?.supervisor_notes || "",
        checklist,
        updatedAt: record?.updated_at || null,
      },
    });
  });

  // PUT /api/records/:npsn (Simpan Skor & KKTP - Hanya Lembaga Pemilik atau Admin)
  router.put("/:npsn", async (c) => {
    const npsn = c.req.param("npsn").trim();
    const profile = c.get("profile");

    if (profile.role === "pengawas") {
      return c.json(
        { error: "Pengawas dilarang mengubah nilai indikator maupun KKTP lembaga." },
        403
      );
    }
    if (profile.role === "lembaga" && profile.username !== npsn) {
      return c.json({ error: "Lembaga hanya dapat mengubah data milik NPSN sendiri." }, 403);
    }

    const body = await c.req.json().catch(() => null);
    const parsed = upsertRecordSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message || "Data nilai atau KKTP tidak valid." },
        400
      );
    }

    const env = c.get("env");
    const token = c.get("accessToken");
    const userClient = getSupabaseUserClient(env, token);
    const adminClient = getSupabaseAdmin(env);

    const { academicYear, scoresBind, scoresMtk, kktpBind, kktpMtk } = parsed.data;

    const { data: saved, error: saveErr } = await userClient
      .from("tka_records")
      .upsert(
        {
          npsn,
          academic_year: academicYear,
          scores_bind: scoresBind,
          scores_mtk: scoresMtk,
          kktp_bind: kktpBind,
          kktp_mtk: kktpMtk,
        },
        { onConflict: "npsn,academic_year" }
      )
      .select("id, updated_at")
      .single();

    if (saveErr || !saved) {
      console.error("[PUT /records/:npsn] error:", saveErr);
      return c.json({ error: "Gagal menyimpan skor dan KKTP ke database." }, 500);
    }

    await recordAuditLog(adminClient, {
      userId: profile.id,
      action: "UPDATE_SCORES_KKTP",
      targetNpsn: npsn,
      details: {
        academicYear,
        kktpBind,
        kktpMtk,
        bindCount: Object.values(scoresBind).filter((v) => v !== "").length,
        mtkCount: Object.values(scoresMtk).filter((v) => v !== "").length,
      },
      c,
    });

    return c.json({
      id: saved.id,
      updatedAt: saved.updated_at,
      message: "Capaian TKA & KKTP berhasil tersimpan ke database.",
    });
  });

  // PATCH /api/records/:npsn/notes (Catatan Supervisi Pengawas / Refleksi Lembaga)
  router.patch("/:npsn/notes", async (c) => {
    const npsn = c.req.param("npsn").trim();
    const profile = c.get("profile");
    const env = c.get("env");
    const adminClient = getSupabaseAdmin(env);
    const userClient = getSupabaseUserClient(env, c.get("accessToken"));

    const allowed = await canAccessSchool(adminClient, profile, npsn);
    if (!allowed) {
      return c.json({ error: "Akses ditolak untuk sekolah ini." }, 403);
    }

    const body = await c.req.json().catch(() => null);
    const parsed = updateNotesSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message || "Format catatan tidak valid." },
        400
      );
    }

    const { academicYear, notes } = parsed.data;

    // Pastikan row tka_records sudah ada untuk tahun ajaran tersebut
    const { data: existing } = await userClient
      .from("tka_records")
      .select("id")
      .eq("npsn", npsn)
      .eq("academic_year", academicYear)
      .maybeSingle();

    let updatedAt = new Date().toISOString();

    if (existing?.id) {
      const { data: upd, error: updErr } = await userClient
        .from("tka_records")
        .update({ supervisor_notes: notes })
        .eq("id", existing.id)
        .select("updated_at")
        .single();

      if (updErr) {
        return c.json({ error: "Gagal memperbarui catatan supervisi." }, 500);
      }
      updatedAt = upd.updated_at;
    } else {
      // Buat baris awal jika belum ada (aman karena pengawas sudah diverifikasi via canAccessSchool)
      const { data: ins, error: insErr } = await adminClient
        .from("tka_records")
        .insert({
          npsn,
          academic_year: academicYear,
          scores_bind: {},
          scores_mtk: {},
          kktp_bind: 70,
          kktp_mtk: 70,
          supervisor_notes: notes,
        })
        .select("updated_at")
        .single();

      if (insErr) {
        return c.json({ error: "Gagal menyimpan catatan supervisi." }, 500);
      }
      updatedAt = ins.updated_at;
    }

    await recordAuditLog(adminClient, {
      userId: profile.id,
      action: "UPDATE_SUPERVISOR_NOTES",
      targetNpsn: npsn,
      details: { academicYear, role: profile.role },
      c,
    });

    return c.json({
      updatedAt,
      message: "Catatan supervisi berhasil disimpan.",
    });
  });

  // POST /api/records/:npsn/checklists
  router.post("/:npsn/checklists", async (c) => {
    const npsn = c.req.param("npsn").trim();
    const profile = c.get("profile");
    if (profile.role === "pengawas") {
      return c.json({ error: "Pengawas hanya dapat melihat ceklis tindak lanjut." }, 403);
    }
    if (profile.role === "lembaga" && profile.username !== npsn) {
      return c.json({ error: "Akses ditolak." }, 403);
    }

    const body = await c.req.json().catch(() => null);
    const parsed = createChecklistSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message || "Data tindak lanjut tidak valid." },
        400
      );
    }

    const env = c.get("env");
    const userClient = getSupabaseUserClient(env, c.get("accessToken"));
    const adminClient = getSupabaseAdmin(env);

    const { academicYear, title, description, plannedDate } = parsed.data;

    let { data: rec } = await userClient
      .from("tka_records")
      .select("id")
      .eq("npsn", npsn)
      .eq("academic_year", academicYear)
      .maybeSingle();

    if (!rec) {
      const { data: createdRec, error: createRecErr } = await userClient
        .from("tka_records")
        .insert({
          npsn,
          academic_year: academicYear,
          scores_bind: {},
          scores_mtk: {},
          kktp_bind: 70,
          kktp_mtk: 70,
        })
        .select("id")
        .single();

      if (createRecErr || !createdRec) {
        return c.json({ error: "Gagal menginisialisasi record TKA." }, 500);
      }
      rec = createdRec;
    }

    const { data: maxOrderRow } = await userClient
      .from("action_checklists")
      .select("sort_order")
      .eq("record_id", rec.id)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextOrder = (maxOrderRow?.sort_order ?? 0) + 1;

    const { data: inserted, error: insErr } = await userClient
      .from("action_checklists")
      .insert({
        record_id: rec.id,
        title,
        description,
        planned_date: plannedDate || null,
        is_done: false,
        source: "manual",
        sort_order: nextOrder,
      })
      .select("id, title, description, planned_date, is_done, source, sort_order, updated_at")
      .single();

    if (insErr || !inserted) {
      return c.json({ error: "Gagal menambah tindak lanjut manual." }, 500);
    }

    await recordAuditLog(adminClient, {
      userId: profile.id,
      action: "CREATE_CHECKLIST",
      targetNpsn: npsn,
      details: { academicYear, checklistId: inserted.id },
      c,
    });

    return c.json(
      {
        item: {
          id: inserted.id,
          title: inserted.title,
          description: inserted.description || "",
          plannedDate: inserted.planned_date || "",
          isDone: Boolean(inserted.is_done),
          source: inserted.source,
          sortOrder: inserted.sort_order,
          updatedAt: inserted.updated_at,
        },
      },
      201
    );
  });

  // PATCH /api/records/:npsn/checklists/:itemId
  router.patch("/:npsn/checklists/:itemId", async (c) => {
    const npsn = c.req.param("npsn").trim();
    const itemId = c.req.param("itemId").trim();
    const profile = c.get("profile");
    if (profile.role === "pengawas") {
      return c.json({ error: "Pengawas tidak diperbolehkan mengubah ceklis." }, 403);
    }
    if (profile.role === "lembaga" && profile.username !== npsn) {
      return c.json({ error: "Akses ditolak." }, 403);
    }

    const body = await c.req.json().catch(() => null);
    const parsed = updateChecklistSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message || "Data perubahan ceklis tidak valid." },
        400
      );
    }

    const env = c.get("env");
    const userClient = getSupabaseUserClient(env, c.get("accessToken"));
    const adminClient = getSupabaseAdmin(env);

    const patchData: Record<string, unknown> = {};
    if (parsed.data.title !== undefined) patchData.title = parsed.data.title;
    if (parsed.data.description !== undefined) patchData.description = parsed.data.description;
    if (parsed.data.plannedDate !== undefined) {
      patchData.planned_date = parsed.data.plannedDate ? parsed.data.plannedDate : null;
    }
    if (parsed.data.isDone !== undefined) patchData.is_done = parsed.data.isDone;

    const { data: updated, error: updErr } = await userClient
      .from("action_checklists")
      .update(patchData)
      .eq("id", itemId)
      .select("id, title, description, planned_date, is_done, source, sort_order, updated_at")
      .single();

    if (updErr || !updated) {
      return c.json({ error: "Gagal memperbarui item tindak lanjut." }, 404);
    }

    await recordAuditLog(adminClient, {
      userId: profile.id,
      action: "UPDATE_CHECKLIST",
      targetNpsn: npsn,
      details: { checklistId: itemId, isDone: updated.is_done },
      c,
    });

    return c.json({
      item: {
        id: updated.id,
        title: updated.title,
        description: updated.description || "",
        plannedDate: updated.planned_date || "",
        isDone: Boolean(updated.is_done),
        source: updated.source,
        sortOrder: updated.sort_order,
        updatedAt: updated.updated_at,
      },
    });
  });

  // DELETE /api/records/:npsn/checklists/:itemId
  router.delete("/:npsn/checklists/:itemId", async (c) => {
    const npsn = c.req.param("npsn").trim();
    const itemId = c.req.param("itemId").trim();
    const profile = c.get("profile");
    if (profile.role === "pengawas") {
      return c.json({ error: "Pengawas tidak diperbolehkan menghapus ceklis." }, 403);
    }
    if (profile.role === "lembaga" && profile.username !== npsn) {
      return c.json({ error: "Akses ditolak." }, 403);
    }

    const env = c.get("env");
    const userClient = getSupabaseUserClient(env, c.get("accessToken"));
    const adminClient = getSupabaseAdmin(env);

    const { error: delErr } = await userClient
      .from("action_checklists")
      .delete()
      .eq("id", itemId);

    if (delErr) {
      return c.json({ error: "Gagal menghapus item tindak lanjut." }, 500);
    }

    await recordAuditLog(adminClient, {
      userId: profile.id,
      action: "DELETE_CHECKLIST",
      targetNpsn: npsn,
      details: { checklistId: itemId },
      c,
    });

    return c.json({ message: "Tindak lanjut berhasil dihapus." });
  });

  return router;
}
