/**
 * CAKRA-TKA — Skrip Migrasi Data dari Google Sheets Apps Script ke Supabase
 * Penggunaan:
 *   node scripts/migrate-from-sheets.js --dry-run
 *   node scripts/migrate-from-sheets.js
 *   node scripts/migrate-from-sheets.js --file=./backup-sheets.json
 */
import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const VALID_YEARS = ["2025/2026", "2026/2027", "2027/2028", "2028/2029"];
const KECAMATAN_NGANJUK = [
  "Bagor",
  "Baron",
  "Berbek",
  "Gondang",
  "Jatikalen",
  "Kertosono",
  "Lengkong",
  "Loceret",
  "Nganjuk",
  "Ngetos",
  "Ngluyu",
  "Ngronggot",
  "Pace",
  "Patianrowo",
  "Prambon",
  "Rejoso",
  "Sawahan",
  "Sukomoro",
  "Tanjunganom",
  "Wilangan",
];

const args = process.argv.slice(2);
const isDryRun = args.includes("--dry-run");
const fileArg = args.find((a) => a.startsWith("--file="));
const inputFilePath = fileArg ? fileArg.split("=")[1] : null;

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const APPS_SCRIPT_URL = process.env.APPS_SCRIPT_URL;
const INTERNAL_EMAIL_DOMAIN = (
  process.env.INTERNAL_EMAIL_DOMAIN || "cakra-tka.nganjuk.id"
).trim();

function normalizeUsername(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "");
}

function normalizeKecamatan(raw) {
  const clean = String(raw || "").replace(/^kec\.?\s*/i, "").trim();
  const match = KECAMATAN_NGANJUK.find(
    (k) => k.toLowerCase() === clean.toLowerCase()
  );
  return match || "Nganjuk";
}

function sanitizeScoreMap(rawObj) {
  const out = {};
  if (!rawObj || typeof rawObj !== "object") return out;
  for (const [k, v] of Object.entries(rawObj)) {
    const indNo = Number(k);
    if (!Number.isInteger(indNo) || indNo < 1 || indNo > 30) continue;
    if (v === "" || v === null || v === undefined) continue;
    const num = Number(v);
    if (Number.isFinite(num) && num >= 0 && num <= 100) {
      out[String(indNo)] = Number(num.toFixed(2));
    }
  }
  return out;
}

function clampKktp(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 70;
  return Math.min(100, Math.max(0, Number(num.toFixed(2))));
}

function stripHtml(text) {
  return String(text || "")
    .replace(/<[^>]*>/g, "")
    .trim();
}

function generateTempPassword() {
  return "Cakra" + crypto.randomBytes(4).toString("hex") + "!";
}

async function loadSourceData() {
  if (inputFilePath) {
    const resolved = path.resolve(inputFilePath);
    console.log(`[SOURCE] Membaca data JSON lokal: ${resolved}`);
    return JSON.parse(fs.readFileSync(resolved, "utf-8"));
  }
  if (!APPS_SCRIPT_URL) {
    throw new Error("APPS_SCRIPT_URL belum diatur di .env dan --file= tidak diberikan.");
  }
  console.log("[SOURCE] Mengambil data dari Google Apps Script...");
  const res = await fetch(`${APPS_SCRIPT_URL}?t=${Date.now()}`);
  if (!res.ok) throw new Error(`HTTP ${res.status} saat mengambil data Google Sheets.`);
  const json = await res.json();
  if (json.status !== "success") {
    throw new Error("Respon Google Apps Script tidak valid (status !== success).");
  }
  return json;
}

async function listAllAuthUsers(supabase) {
  const map = new Map();
  let page = 1;
  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    for (const u of data.users || []) {
      if (u.email) map.set(u.email.toLowerCase(), u);
    }
    if (!data.users || data.users.length < 200) break;
    page++;
  }
  return map;
}

async function main() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error("[ERROR] SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi di .env");
    process.exit(1);
  }

  const source = await loadSourceData();
  const accounts = Array.isArray(source.accounts) ? source.accounts : [];
  const records = Array.isArray(source.records) ? source.records : [];

  console.log(
    `[DATA] Ditemukan ${accounts.length} akun dan ${records.length} record sekolah. Mode: ${
      isDryRun ? "DRY-RUN (tidak menulis ke DB)" : "EKSEKUSI MIGRASI"
    }`
  );

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const existingAuthByEmail = isDryRun ? new Map() : await listAllAuthUsers(supabase);
  const passwordResetReport = [];
  const stats = {
    accountsProcessed: 0,
    schoolsUpserted: 0,
    assignmentsUpserted: 0,
    recordsUpserted: 0,
    checklistsInserted: 0,
    errors: [],
  };

  const supervisorAssignmentsQueue = [];

  // 1. Migrasi Akun & Sekolah
  for (const acc of accounts) {
    const username = normalizeUsername(acc.username);
    if (!username || username === "pengawas_demo") continue;

    const role = ["lembaga", "pengawas", "admin"].includes(acc.role) ? acc.role : "lembaga";
    const fullName = String(acc.name || username).trim();
    const kecamatan = normalizeKecamatan(acc.kecamatan);
    const email = `${username}@${INTERNAL_EMAIL_DOMAIN}`;

    let password = String(acc.password || "");
    if (password.length < 6) {
      password = generateTempPassword();
      passwordResetReport.push({
        username,
        fullName,
        role,
        reason: "Password lama di Sheets < 6 karakter (diganti sementara)",
        temporaryPassword: password,
      });
    }

    stats.accountsProcessed++;

    if (isDryRun) {
      if (role === "lembaga") stats.schoolsUpserted++;
      continue;
    }

    try {
      let authUser = existingAuthByEmail.get(email.toLowerCase());
      if (!authUser) {
        const { data: created, error: createErr } = await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { username, full_name: fullName, role, kecamatan },
        });
        if (createErr || !created.user) {
          throw new Error(createErr?.message || "Gagal membuat Auth user");
        }
        authUser = created.user;
        existingAuthByEmail.set(email.toLowerCase(), authUser);
      }

      const { error: profErr } = await supabase.from("profiles").upsert(
        {
          id: authUser.id,
          username,
          full_name: fullName,
          role,
          kecamatan,
          assignment_kecamatan: acc.assignmentKecamatan
            ? normalizeKecamatan(acc.assignmentKecamatan)
            : null,
          is_active: true,
        },
        { onConflict: "id" }
      );
      if (profErr) throw profErr;

      if (role === "lembaga") {
        const { error: schErr } = await supabase.from("schools").upsert(
          { npsn: username, school_name: fullName, kecamatan },
          { onConflict: "npsn" }
        );
        if (schErr) throw schErr;
        stats.schoolsUpserted++;
      } else if (role === "pengawas" && Array.isArray(acc.supervisedSchools)) {
        supervisorAssignmentsQueue.push({
          supervisorId: authUser.id,
          kecamatan: acc.assignmentKecamatan
            ? normalizeKecamatan(acc.assignmentKecamatan)
            : kecamatan,
          schools: acc.supervisedSchools.map(normalizeUsername).filter(Boolean),
        });
      }
    } catch (err) {
      stats.errors.push(`Account ${username}: ${err.message}`);
    }
  }

  // 2. Pastikan seluruh NPSN pada Records terdaftar di tabel schools & migrasikan nilai per tahun ajaran
  for (const rec of records) {
    const npsn = normalizeUsername(rec.npsn);
    if (!npsn) continue;

    const schoolName = String(rec.schoolName || `SD (${npsn})`).trim();
    const kecamatan = normalizeKecamatan(rec.kecamatan);

    if (!isDryRun) {
      const { error: schErr } = await supabase.from("schools").upsert(
        { npsn, school_name: schoolName, kecamatan },
        { onConflict: "npsn" }
      );
      if (schErr) {
        stats.errors.push(`School ${npsn}: ${schErr.message}`);
        continue;
      }
    }

    // Gabungkan tahun ajaran aktif & snapshot academicYears
    const yearSnapshots = new Map();
    const activeYr = VALID_YEARS.includes(rec.academicYear) ? rec.academicYear : "2026/2027";
    yearSnapshots.set(activeYr, {
      scoresBind: rec.scoresBind,
      scoresMtk: rec.scoresMtk,
      kktpBind: rec.kktpBind,
      kktpMtk: rec.kktpMtk,
      aiAnalysis: rec.aiAnalysis,
      checklist: rec.checklist,
      notes: rec.notes,
    });

    if (rec.academicYears && typeof rec.academicYears === "object") {
      for (const [yr, snap] of Object.entries(rec.academicYears)) {
        if (VALID_YEARS.includes(yr) && snap && typeof snap === "object" && !yearSnapshots.has(yr)) {
          yearSnapshots.set(yr, snap);
        }
      }
    }

    for (const [academicYear, snap] of yearSnapshots.entries()) {
      stats.recordsUpserted++;
      const checklistArr = Array.isArray(snap.checklist) ? snap.checklist : [];
      if (isDryRun) {
        stats.checklistsInserted += checklistArr.length;
        continue;
      }

      try {
        const aiDiagnosis = snap.aiAnalysis?.diagnosis
          ? stripHtml(snap.aiAnalysis.diagnosis)
          : null;
        const aiGeneratedAt = snap.aiAnalysis?.generatedAt || null;

        const { data: savedRec, error: recErr } = await supabase
          .from("tka_records")
          .upsert(
            {
              npsn,
              academic_year: academicYear,
              scores_bind: sanitizeScoreMap(snap.scoresBind),
              scores_mtk: sanitizeScoreMap(snap.scoresMtk),
              kktp_bind: clampKktp(snap.kktpBind),
              kktp_mtk: clampKktp(snap.kktpMtk),
              ai_diagnosis: aiDiagnosis,
              ai_generated_at: aiGeneratedAt,
              ai_provider: aiDiagnosis ? "migrated-sheets" : null,
              supervisor_notes: stripHtml(snap.notes),
            },
            { onConflict: "npsn,academic_year" }
          )
          .select("id")
          .single();

        if (recErr || !savedRec) throw new Error(recErr?.message || "Gagal upsert tka_records");

        if (checklistArr.length > 0) {
          await supabase.from("action_checklists").delete().eq("record_id", savedRec.id);
          const rows = checklistArr.map((item, idx) => ({
            record_id: savedRec.id,
            title: String(item.title || `Aksi ${idx + 1}`).slice(0, 250),
            description: String(item.desc || item.description || "").slice(0, 1500),
            planned_date: /^\d{4}-\d{2}-\d{2}$/.test(String(item.plannedDate || ""))
              ? item.plannedDate
              : null,
            is_done: Boolean(item.done ?? item.isDone),
            source: item.source === "manual" ? "manual" : "ai",
            sort_order: idx + 1,
          }));
          const { error: chkErr } = await supabase.from("action_checklists").insert(rows);
          if (chkErr) throw chkErr;
          stats.checklistsInserted += rows.length;
        }
      } catch (err) {
        stats.errors.push(`Record ${npsn} (${academicYear}): ${err.message}`);
      }
    }
  }

  // 3. Migrasi supervisor_assignments setelah semua sekolah masuk
  if (!isDryRun) {
    for (const item of supervisorAssignmentsQueue) {
      for (const schoolNpsn of item.schools) {
        const { data: sch } = await supabase
          .from("schools")
          .select("npsn, kecamatan")
          .eq("npsn", schoolNpsn)
          .maybeSingle();
        if (!sch) continue;

        const { error: assErr } = await supabase.from("supervisor_assignments").upsert(
          {
            supervisor_id: item.supervisorId,
            school_npsn: sch.npsn,
            kecamatan: sch.kecamatan,
          },
          { onConflict: "supervisor_id,school_npsn" }
        );
        if (!assErr) stats.assignmentsUpserted++;
      }
    }
  }

  if (passwordResetReport.length > 0 && !isDryRun) {
    const reportName = `migration-report-${Date.now()}.json`;
    fs.writeFileSync(reportName, JSON.stringify(passwordResetReport, null, 2), "utf-8");
    console.log(
      `[INFO] ${passwordResetReport.length} akun memiliki password lama <6 karakter. Password sementara disimpan di ${reportName} (JANGAN di-commit ke Git).`
    );
  }

  console.log("\n=== RINGKASAN MIGRASI ===");
  console.log(JSON.stringify(stats, null, 2));
  if (stats.errors.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("[FATAL]", err);
  process.exit(1);
});
