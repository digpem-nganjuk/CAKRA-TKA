import { Hono } from "hono";
import type { AppVariables, EnvConfig } from "../types.ts";
import { getSupabaseAdmin, getSupabaseUserClient } from "../lib/supabase.ts";
import { analyzeRequestSchema, sanitizeText } from "../lib/validators.ts";
import { createRateLimiter } from "../lib/rateLimit.ts";
import { recordAuditLog } from "../lib/audit.ts";
import { requireAuth } from "../middleware/auth.ts";
import {
  buildLocalAiAnalysis,
  getInterventionIndicators,
  getLowestIndicators,
  type ScoreMap,
} from "../../../shared/masterData.ts";

interface GeminiStructuredResponse {
  diagnosis: string;
  recommendations: Array<{ title: string; description: string }>;
}

async function callGeminiPedagogicalAnalysis(
  env: EnvConfig,
  params: {
    schoolName: string;
    academicYear: string;
    kktpBind: number;
    kktpMtk: number;
    scoresBind: ScoreMap;
    scoresMtk: ScoreMap;
  }
): Promise<{ diagnosis: string; recommendations: Array<{ title: string; description: string }>; provider: string } | null> {
  if (!env.GEMINI_API_KEY) return null;

  const model = env.GEMINI_MODEL || "gemini-2.0-flash";
  const lowest = getLowestIndicators(params.scoresBind, params.scoresMtk, 6);
  const interventions = getInterventionIndicators(
    params.scoresBind,
    params.scoresMtk,
    params.kktpBind,
    params.kktpMtk
  );

  const prompt = [
    "Anda adalah Pakar Pedagogis Sekolah Dasar Dinas Pendidikan Kabupaten Nganjuk.",
    `Analisis capaian Tes Kemampuan Akademik (TKA) untuk ${params.schoolName} Tahun Ajaran ${params.academicYear}.`,
    `KKTP Bahasa Indonesia: ${params.kktpBind}, KKTP Matematika: ${params.kktpMtk}.`,
    `Jumlah indikator di bawah KKTP -> Bahasa Indonesia: ${interventions.bind.length}, Matematika: ${interventions.mtk.length}.`,
    "6 indikator dengan skor terendah:",
    ...lowest.map(
      (item, idx) =>
        `${idx + 1}. [${item.subject} #${item.indNo}] ${item.name} -> Skor: ${item.score.toFixed(1)}`
    ),
    "",
    "Balas HANYA dalam JSON valid tanpa markdown dengan struktur persis berikut:",
    `{"diagnosis":"paragraf diagnosis pedagogis komprehensif 3-4 kalimat dalam Bahasa Indonesia baku tanpa tag HTML","recommendations":[{"title":"judul aksi singkat maksimal 100 karakter","description":"deskripsi langkah konkret di kelas/KKG maksimal 250 karakter"}]}`,
    "Berikan tepat 6 rekomendasi aksi yang konkret, terukur, dan relevan untuk guru SD kelas tinggi.",
  ].join("\n");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 1200,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) {
      console.warn(`[Gemini API] HTTP ${res.status}, fallback ke mesin aturan lokal.`);
      return null;
    }

    const payload = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    const parsed = JSON.parse(cleaned) as GeminiStructuredResponse;

    if (
      typeof parsed?.diagnosis !== "string" ||
      !Array.isArray(parsed?.recommendations) ||
      parsed.recommendations.length === 0
    ) {
      return null;
    }

    return {
      diagnosis: sanitizeText(parsed.diagnosis),
      recommendations: parsed.recommendations.slice(0, 8).map((r) => ({
        title: sanitizeText(String(r.title || "Tindak Lanjut Pembelajaran")).slice(0, 240),
        description: sanitizeText(String(r.description || "")).slice(0, 1400),
      })),
      provider: `gemini:${model}`,
    };
  } catch (err) {
    console.warn("[Gemini API] gagal/timeout, menggunakan fallback lokal:", err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function createAnalyzeRoutes(): Hono<{ Variables: AppVariables }> {
  const router = new Hono<{ Variables: AppVariables }>();

  const aiLimiter = createRateLimiter({
    name: "ai-analyze",
    windowMs: 60_000,
    max: 10,
    message: "Batas permintaan analisis AI tercapai. Silakan tunggu 1 menit.",
  });

  router.post("/", requireAuth, aiLimiter, async (c) => {
    const profile = c.get("profile");
    if (profile.role === "pengawas") {
      return c.json(
        { error: "Pengawas tidak diperbolehkan menjalankan atau menimpa analisis AI lembaga." },
        403
      );
    }

    const body = await c.req.json().catch(() => null);
    const parsed = analyzeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message || "Parameter analisis tidak valid." },
        400
      );
    }

    const { npsn, academicYear } = parsed.data;
    if (profile.role === "lembaga" && profile.username !== npsn) {
      return c.json({ error: "Akses ditolak untuk NPSN sekolah lain." }, 403);
    }

    const env = c.get("env");
    const userClient = getSupabaseUserClient(env, c.get("accessToken"));
    const adminClient = getSupabaseAdmin(env);

    const { data: school } = await userClient
      .from("schools")
      .select("npsn, school_name")
      .eq("npsn", npsn)
      .maybeSingle();

    if (!school) {
      return c.json({ error: "Satuan pendidikan tidak ditemukan." }, 404);
    }

    const { data: existingRec } = await userClient
      .from("tka_records")
      .select("id, scores_bind, scores_mtk, kktp_bind, kktp_mtk")
      .eq("npsn", npsn)
      .eq("academic_year", academicYear)
      .maybeSingle();

    const scoresBind: ScoreMap =
      parsed.data.scoresBind || (existingRec?.scores_bind as ScoreMap) || {};
    const scoresMtk: ScoreMap =
      parsed.data.scoresMtk || (existingRec?.scores_mtk as ScoreMap) || {};
    const kktpBind = parsed.data.kktpBind ?? (existingRec ? Number(existingRec.kktp_bind) : 70);
    const kktpMtk = parsed.data.kktpMtk ?? (existingRec ? Number(existingRec.kktp_mtk) : 70);

    const lowest = getLowestIndicators(scoresBind, scoresMtk, 4);
    if (lowest.length === 0) {
      return c.json(
        {
          error:
            "Isi minimal beberapa skor indikator terlebih dahulu sebelum menjalankan analisis AI.",
        },
        400
      );
    }

    const geminiResult = await callGeminiPedagogicalAnalysis(env, {
      schoolName: school.school_name,
      academicYear,
      kktpBind,
      kktpMtk,
      scoresBind,
      scoresMtk,
    });

    const finalAnalysis =
      geminiResult ||
      buildLocalAiAnalysis({
        schoolName: school.school_name,
        scoresBind,
        scoresMtk,
        kktpBind,
        kktpMtk,
      });

    const generatedAt = new Date().toISOString();

    const { data: savedRecord, error: saveErr } = await userClient
      .from("tka_records")
      .upsert(
        {
          npsn,
          academic_year: academicYear,
          scores_bind: scoresBind,
          scores_mtk: scoresMtk,
          kktp_bind: kktpBind,
          kktp_mtk: kktpMtk,
          ai_diagnosis: finalAnalysis.diagnosis,
          ai_generated_at: generatedAt,
          ai_provider: finalAnalysis.provider,
        },
        { onConflict: "npsn,academic_year" }
      )
      .select("id, updated_at")
      .single();

    if (saveErr || !savedRecord) {
      console.error("[POST /analyze] save error:", saveErr);
      return c.json({ error: "Gagal menyimpan hasil analisis AI." }, 500);
    }

    // Hapus checklist sumber 'ai' sebelumnya (pertahankan checklist 'manual')
    await userClient
      .from("action_checklists")
      .delete()
      .eq("record_id", savedRecord.id)
      .eq("source", "ai");

    if (finalAnalysis.recommendations.length > 0) {
      await userClient.from("action_checklists").insert(
        finalAnalysis.recommendations.map((item, idx) => ({
          record_id: savedRecord.id,
          title: item.title,
          description: item.description,
          planned_date: null,
          is_done: false,
          source: "ai",
          sort_order: idx + 1,
        }))
      );
    }

    const { data: checklistRows } = await userClient
      .from("action_checklists")
      .select("id, title, description, planned_date, is_done, source, sort_order, updated_at")
      .eq("record_id", savedRecord.id)
      .order("sort_order", { ascending: true })
      .order("updated_at", { ascending: true });

    await recordAuditLog(adminClient, {
      userId: profile.id,
      action: "RUN_AI_ANALYSIS",
      targetNpsn: npsn,
      details: { academicYear, provider: finalAnalysis.provider },
      c,
    });

    return c.json({
      diagnosis: finalAnalysis.diagnosis,
      provider: finalAnalysis.provider,
      generatedAt,
      updatedAt: savedRecord.updated_at,
      checklist: (checklistRows || []).map((item) => ({
        id: item.id,
        title: item.title,
        description: item.description || "",
        plannedDate: item.planned_date || "",
        isDone: Boolean(item.is_done),
        source: item.source === "ai" ? "ai" : "manual",
        sortOrder: item.sort_order ?? 0,
        updatedAt: item.updated_at,
      })),
    });
  });

  return router;
}
