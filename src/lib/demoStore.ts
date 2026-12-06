import {
  ACADEMIC_YEARS,
  BIND_STRUCTURE,
  MTK_STRUCTURE,
  buildLocalAiAnalysis,
  calculateSubjectStats,
  getLowestIndicators,
  type AcademicYear,
  type ScoreMap,
} from "../../shared/masterData";
import type { AuthUser, ChecklistItem, RekapSchoolRow, SchoolOption, TkaRecord } from "../types";

export const DEMO_LEMBAGA_USER: AuthUser = {
  id: "demo-lembaga-20538001",
  username: "20538001",
  fullName: "SD Negeri 1 Nganjuk (Simulasi)",
  role: "lembaga",
  kecamatan: "Nganjuk",
};

export const DEMO_PENGAWAS_USER: AuthUser = {
  id: "demo-pengawas-001",
  username: "pengawas_demo",
  fullName: "Drs. Hadi Santoso, M.Pd. (Pengawas Simulasi)",
  role: "pengawas",
  kecamatan: "Nganjuk",
  assignmentKecamatan: "Nganjuk",
};

const DEMO_SCHOOLS: SchoolOption[] = [
  { npsn: "20538001", schoolName: "SD Negeri 1 Nganjuk (Simulasi)", kecamatan: "Nganjuk" },
  { npsn: "20538002", schoolName: "SD Negeri 2 Ganungkidul (Simulasi)", kecamatan: "Nganjuk" },
];

function createSeedScores(offset: number): { bind: ScoreMap; mtk: ScoreMap } {
  const bind: ScoreMap = {};
  const mtk: ScoreMap = {};

  BIND_STRUCTURE.filter((r) => r.level === "Indikator").forEach((r, idx) => {
    if (r.indNo !== undefined) {
      bind[String(r.indNo)] =
        idx % 5 === 0 ? Math.min(95, 54 + offset) : idx % 3 === 0 ? 66 + offset : 78;
    }
  });
  MTK_STRUCTURE.filter((r) => r.level === "Indikator").forEach((r, idx) => {
    if (r.indNo !== undefined) {
      mtk[String(r.indNo)] =
        idx % 4 === 0 ? Math.min(95, 48 + offset) : idx % 3 === 0 ? 62 + offset : 74;
    }
  });
  return { bind, mtk };
}

class DemoMemoryStore {
  private records = new Map<string, TkaRecord>();
  private assignedNpsns = new Set<string>(["20538001", "20538002"]);

  constructor() {
    this.reset();
  }

  reset(): void {
    this.records.clear();
    this.assignedNpsns = new Set(["20538001", "20538002"]);

    DEMO_SCHOOLS.forEach((sch, index) => {
      for (const year of ACADEMIC_YEARS) {
        const key = `${sch.npsn}:${year}`;
        const seed = year === "2026/2027" ? createSeedScores(index * 4) : { bind: {}, mtk: {} };
        this.records.set(key, {
          id: `demo-rec-${sch.npsn}-${year}`,
          npsn: sch.npsn,
          schoolName: sch.schoolName,
          kecamatan: sch.kecamatan,
          academicYear: year,
          scoresBind: seed.bind,
          scoresMtk: seed.mtk,
          kktpBind: 70,
          kktpMtk: 70,
          aiDiagnosis: null,
          aiGeneratedAt: null,
          aiProvider: null,
          supervisorNotes:
            year === "2026/2027"
              ? "Perlu penguatan literasi inferensial dan pemecahan masalah geometri."
              : "",
          checklist: [],
          updatedAt: new Date().toISOString(),
        });
      }
    });
  }

  getSchools(kecamatan = "ALL", mode = "monitored"): SchoolOption[] {
    return DEMO_SCHOOLS.filter((s) => {
      if (kecamatan !== "ALL" && s.kecamatan !== kecamatan) return false;
      if (mode !== "assignable" && !this.assignedNpsns.has(s.npsn)) return false;
      return true;
    });
  }

  getAssignedNpsns(): string[] {
    return Array.from(this.assignedNpsns);
  }

  setAssignments(kecamatan: string, npsns: string[]): string[] {
    for (const s of DEMO_SCHOOLS) {
      if (s.kecamatan === kecamatan) {
        this.assignedNpsns.delete(s.npsn);
      }
    }
    for (const n of npsns) {
      this.assignedNpsns.add(n);
    }
    return this.getAssignedNpsns();
  }

  getRecord(npsn: string, year: AcademicYear): TkaRecord {
    const key = `${npsn}:${year}`;
    const found = this.records.get(key);
    if (found) return structuredClone(found);
    const school = DEMO_SCHOOLS.find((s) => s.npsn === npsn) || DEMO_SCHOOLS[0];
    const empty: TkaRecord = {
      id: `demo-rec-${npsn}-${year}`,
      npsn: school.npsn,
      schoolName: school.schoolName,
      kecamatan: school.kecamatan,
      academicYear: year,
      scoresBind: {},
      scoresMtk: {},
      kktpBind: 70,
      kktpMtk: 70,
      aiDiagnosis: null,
      aiGeneratedAt: null,
      aiProvider: null,
      supervisorNotes: "",
      checklist: [],
      updatedAt: new Date().toISOString(),
    };
    this.records.set(key, empty);
    return structuredClone(empty);
  }

  saveRecord(record: TkaRecord): TkaRecord {
    const key = `${record.npsn}:${record.academicYear}`;
    const updated = { ...structuredClone(record), updatedAt: new Date().toISOString() };
    this.records.set(key, updated);
    return structuredClone(updated);
  }

  runAnalysis(npsn: string, year: AcademicYear): TkaRecord {
    const rec = this.getRecord(npsn, year);
    const result = buildLocalAiAnalysis({
      schoolName: rec.schoolName,
      scoresBind: rec.scoresBind,
      scoresMtk: rec.scoresMtk,
      kktpBind: rec.kktpBind,
      kktpMtk: rec.kktpMtk,
    });
    const manualItems = rec.checklist.filter((c) => c.source === "manual");
    const aiItems: ChecklistItem[] = result.recommendations.map((item, idx) => ({
      id: `demo-ai-${Date.now()}-${idx}`,
      title: item.title,
      description: item.description,
      plannedDate: "",
      isDone: false,
      source: "ai",
      sortOrder: idx + 1,
    }));
    rec.aiDiagnosis = result.diagnosis;
    rec.aiProvider = "demo-sandbox";
    rec.aiGeneratedAt = new Date().toISOString();
    rec.checklist = [...aiItems, ...manualItems];
    return this.saveRecord(rec);
  }

  getRekap(year: AcademicYear, search = "", kecamatan = "ALL"): RekapSchoolRow[] {
    return this.getSchools(kecamatan, "monitored")
      .filter((s) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return s.npsn.toLowerCase().includes(q) || s.schoolName.toLowerCase().includes(q);
      })
      .map((s) => {
        const rec = this.getRecord(s.npsn, year);
        const bAvg = calculateSubjectStats(BIND_STRUCTURE, rec.scoresBind).overallAvg;
        const mAvg = calculateSubjectStats(MTK_STRUCTURE, rec.scoresMtk).overallAvg;
        const lowest = getLowestIndicators(rec.scoresBind, rec.scoresMtk, 1)[0] || null;
        const done = rec.checklist.filter((c) => c.isDone).length;
        const total = rec.checklist.length;
        return {
          npsn: s.npsn,
          schoolName: s.schoolName,
          kecamatan: s.kecamatan,
          avgBind: Number(bAvg.toFixed(1)),
          avgMtk: Number(mAvg.toFixed(1)),
          lowestIndicator: lowest
            ? { subject: lowest.subject, indNo: lowest.indNo, score: lowest.score }
            : null,
          checklistDone: done,
          checklistTotal: total,
          checklistPct: total > 0 ? Math.round((done / total) * 100) : 0,
          updatedAt: rec.updatedAt,
        };
      });
  }
}

export const demoStore = new DemoMemoryStore();
