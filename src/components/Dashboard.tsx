import { useCallback, useEffect, useRef, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Calculator,
  CheckCircle2,
  CheckSquare,
  CloudOff,
  Eye,
  LayoutGrid,
  Loader2,
  MapPin,
  Printer,
  Save,
  ShieldCheck,
  Sparkles,
  Wand2,
} from "lucide-react";
import {
  ACADEMIC_YEARS,
  BIND_STRUCTURE,
  KECAMATAN_NGANJUK,
  MTK_STRUCTURE,
  calculateSubjectStats,
  getPredikat,
  type AcademicYear,
  type ScoreMap,
} from "../../shared/masterData";
import { apiFetch } from "../lib/api";
import { demoStore } from "../lib/demoStore";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import type { ChecklistItem, SaveSyncStatus, SchoolOption, TkaRecord } from "../types";
import { AiAnalysisPanel } from "./AiAnalysisPanel";
import { AdminPanel } from "./AdminPanel";
import { IndicatorTable } from "./IndicatorTable";
import { MobileBottomNav, type DashboardTab } from "./MobileBottomNav";
import { PrintReport } from "./PrintReport";
import { RekapPanel } from "./RekapPanel";

function createEmptyRecord(
  npsn: string,
  schoolName: string,
  kecamatan: string,
  year: AcademicYear
): TkaRecord {
  return {
    id: null,
    npsn,
    schoolName,
    kecamatan,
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
    updatedAt: null,
  };
}

export function Dashboard() {
  const { user, isDemoMode, switchDemoRole } = useAuth();
  const { showToast } = useToast();

  const [academicYear, setAcademicYear] = useState<AcademicYear>("2026/2027");
  const [activeTab, setActiveTab] = useState<DashboardTab>("bind");
  const [activeNpsn, setActiveNpsn] = useState<string>("");
  const [record, setRecord] = useState<TkaRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(false);

  // Sync status & debounce ref
  const [syncStatus, setSyncStatus] = useState<SaveSyncStatus>("idle");
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestDirtyRecordRef = useRef<TkaRecord | null>(null);

  // Pengawas / Admin school selection & assignments
  const [filterKec, setFilterKec] = useState<string>("ALL");
  const [monitoredSchools, setMonitoredSchools] = useState<SchoolOption[]>([]);
  const [assignKec, setAssignKec] = useState<string>(user?.assignmentKecamatan || user?.kecamatan || "");
  const [assignableSchools, setAssignableSchools] = useState<SchoolOption[]>([]);
  const [assignedNpsnSet, setAssignedNpsnSet] = useState<Set<string>>(new Set());
  const [selectedAssignNpsns, setSelectedAssignNpsns] = useState<string[]>([]);
  const [savingAssignments, setSavingAssignments] = useState(false);

  // AI & Notes states
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSavingNotes, setIsSavingNotes] = useState(false);

  const isSupervisorOrAdmin = user?.role === "pengawas" || user?.role === "admin";
  const isAdmin = user?.role === "admin" && !isDemoMode;
  const isPengawas = user?.role === "pengawas";
  const canEditScoresAndKktp = !isPengawas;

  // Load monitored schools & supervisor assignments
  const loadMonitoredSchools = useCallback(
    async (kec = filterKec) => {
      if (!user || user.role === "lembaga") return;
      try {
        if (isDemoMode) {
          const list = demoStore.getSchools(kec, "monitored");
          setMonitoredSchools(list);
          setActiveNpsn((prev) =>
            prev && list.some((s) => s.npsn === prev) ? prev : list[0]?.npsn || ""
          );
          return;
        }

        const res = await apiFetch<{ schools: SchoolOption[] }>(
          `/api/schools/list?kecamatan=${encodeURIComponent(kec)}&mode=monitored`
        );
        setMonitoredSchools(res.schools);
        setActiveNpsn((prev) =>
          prev && res.schools.some((s) => s.npsn === prev)
            ? prev
            : res.schools[0]?.npsn || ""
        );
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Gagal memuat daftar satuan pendidikan.",
          "error"
        );
      }
    },
    [user, filterKec, isDemoMode, showToast]
  );

  const loadSupervisorAssignments = useCallback(async () => {
    if (!user || user.role !== "pengawas") return;
    try {
      if (isDemoMode) {
        const assigned = demoStore.getAssignedNpsns();
        setAssignedNpsnSet(new Set(assigned));
        return;
      }
      const res = await apiFetch<{
        assignmentKecamatan: string;
        assignedSchools: Array<{ npsn: string; kecamatan: string }>;
      }>("/api/schools/assignments");
      const npsns = res.assignedSchools.map((a) => a.npsn);
      setAssignedNpsnSet(new Set(npsns));
      if (res.assignmentKecamatan) setAssignKec(res.assignmentKecamatan);
    } catch {
      // Abaikan jika belum ada assignment
    }
  }, [user, isDemoMode]);

  const loadAssignableSchools = useCallback(
    async (kec: string) => {
      if (!kec || user?.role !== "pengawas") {
        setAssignableSchools([]);
        return;
      }
      try {
        if (isDemoMode) {
          const list = demoStore.getSchools(kec, "assignable");
          setAssignableSchools(list);
          setSelectedAssignNpsns(
            list.filter((s) => assignedNpsnSet.has(s.npsn)).map((s) => s.npsn)
          );
          return;
        }
        const res = await apiFetch<{ schools: SchoolOption[] }>(
          `/api/schools/list?kecamatan=${encodeURIComponent(kec)}&mode=assignable`
        );
        setAssignableSchools(res.schools);
        setSelectedAssignNpsns(
          res.schools.filter((s) => assignedNpsnSet.has(s.npsn)).map((s) => s.npsn)
        );
      } catch {
        setAssignableSchools([]);
      }
    },
    [user?.role, isDemoMode, assignedNpsnSet]
  );

  // Init on user change
  useEffect(() => {
    if (!user) return;
    setActiveTab("bind");
    if (user.role === "lembaga") {
      setActiveNpsn(user.username);
    } else {
      loadMonitoredSchools("ALL");
      if (user.role === "pengawas") {
        loadSupervisorAssignments();
      }
    }
  }, [user, loadMonitoredSchools, loadSupervisorAssignments]);

  useEffect(() => {
    if (user?.role === "pengawas" && assignKec) {
      loadAssignableSchools(assignKec);
    }
  }, [user?.role, assignKec, loadAssignableSchools]);

  // Load active school record
  const fetchRecord = useCallback(
    async (npsn: string, year: AcademicYear) => {
      if (!npsn) {
        setRecord(null);
        return;
      }
      setLoadingRecord(true);
      try {
        if (isDemoMode) {
          const rec = demoStore.getRecord(npsn, year);
          setRecord(rec);
          setSyncStatus("demo");
          return;
        }
        const res = await apiFetch<{ record: TkaRecord }>(
          `/api/records/${encodeURIComponent(npsn)}?year=${encodeURIComponent(year)}`
        );
        setRecord(res.record);
        setSyncStatus("saved");
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Gagal memuat data capaian sekolah.",
          "error"
        );
        if (user?.role === "lembaga") {
          setRecord(createEmptyRecord(npsn, user.fullName, user.kecamatan, year));
        } else {
          setRecord(null);
        }
      } finally {
        setLoadingRecord(false);
      }
    },
    [isDemoMode, showToast, user]
  );

  useEffect(() => {
    if (activeNpsn) {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      fetchRecord(activeNpsn, academicYear);
    } else {
      setRecord(null);
    }
  }, [activeNpsn, academicYear, fetchRecord]);

  // Save scores & KKTP to server or demoStore
  const persistScoresAndKktp = useCallback(
    async (target: TkaRecord, notify = false) => {
      if (isPengawas) return;
      setSyncStatus("saving");
      try {
        if (isDemoMode) {
          const saved = demoStore.saveRecord(target);
          setRecord((prev) =>
            prev && prev.npsn === saved.npsn && prev.academicYear === saved.academicYear
              ? { ...prev, updatedAt: saved.updatedAt }
              : prev
          );
          setSyncStatus("demo");
          if (notify) showToast("Simulasi nilai berhasil disimpan di memori demo!", "success");
          return;
        }

        const res = await apiFetch<{ id: string; updatedAt: string; message: string }>(
          `/api/records/${encodeURIComponent(target.npsn)}`,
          {
            method: "PUT",
            body: JSON.stringify({
              academicYear: target.academicYear,
              scoresBind: target.scoresBind,
              scoresMtk: target.scoresMtk,
              kktpBind: target.kktpBind,
              kktpMtk: target.kktpMtk,
            }),
          }
        );

        setRecord((prev) =>
          prev && prev.npsn === target.npsn && prev.academicYear === target.academicYear
            ? { ...prev, id: res.id, updatedAt: res.updatedAt }
            : prev
        );
        setSyncStatus("saved");
        if (notify) showToast(res.message, "success");
      } catch (err) {
        setSyncStatus("error");
        showToast(
          err instanceof Error ? err.message : "Gagal menyimpan data ke server.",
          "error"
        );
      }
    },
    [isPengawas, isDemoMode, showToast]
  );

  const scheduleAutoSave = useCallback(
    (nextRecord: TkaRecord) => {
      if (isPengawas) return;
      latestDirtyRecordRef.current = nextRecord;
      setSyncStatus(isDemoMode ? "demo" : "dirty");
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        if (latestDirtyRecordRef.current) {
          persistScoresAndKktp(latestDirtyRecordRef.current, false);
        }
      }, 1500);
    },
    [isPengawas, isDemoMode, persistScoresAndKktp]
  );

  const handleScoreChange = (subject: "bind" | "mtk", indNo: number, val: number | "") => {
    if (!record || isPengawas) return;
    const next: TkaRecord = {
      ...record,
      scoresBind:
        subject === "bind"
          ? { ...record.scoresBind, [String(indNo)]: val }
          : record.scoresBind,
      scoresMtk:
        subject === "mtk"
          ? { ...record.scoresMtk, [String(indNo)]: val }
          : record.scoresMtk,
    };
    setRecord(next);
    scheduleAutoSave(next);
  };

  const handleBulkImport = (subject: "bind" | "mtk", imported: ScoreMap) => {
    if (!record || isPengawas) return;
    const next: TkaRecord = {
      ...record,
      scoresBind:
        subject === "bind" ? { ...record.scoresBind, ...imported } : record.scoresBind,
      scoresMtk:
        subject === "mtk" ? { ...record.scoresMtk, ...imported } : record.scoresMtk,
    };
    setRecord(next);
    persistScoresAndKktp(next, true);
  };

  const handleKktpChange = (subject: "bind" | "mtk", rawValue: string) => {
    if (!record || isPengawas) return;
    const num = Number(rawValue);
    if (!Number.isFinite(num) || num < 0 || num > 100) return;
    const next: TkaRecord = {
      ...record,
      kktpBind: subject === "bind" ? num : record.kktpBind,
      kktpMtk: subject === "mtk" ? num : record.kktpMtk,
    };
    setRecord(next);
    scheduleAutoSave(next);
  };

  const handleFillDemoScores = () => {
    if (!record || isPengawas) return;
    const scoresBind: ScoreMap = {};
    const scoresMtk: ScoreMap = {};
    BIND_STRUCTURE.filter((r) => r.level === "Indikator").forEach((r) => {
      if (r.indNo !== undefined) scoresBind[String(r.indNo)] = Math.floor(45 + Math.random() * 48);
    });
    MTK_STRUCTURE.filter((r) => r.level === "Indikator").forEach((r) => {
      if (r.indNo !== undefined) scoresMtk[String(r.indNo)] = Math.floor(42 + Math.random() * 50);
    });
    const next = { ...record, scoresBind, scoresMtk };
    setRecord(next);
    scheduleAutoSave(next);
    showToast("Nilai simulasi 60 indikator berhasil diisi!", "info");
  };

  const handleSaveSupervisorAssignments = async () => {
    if (!assignKec) {
      showToast("Pilih kecamatan terlebih dahulu.", "warning");
      return;
    }
    setSavingAssignments(true);
    try {
      if (isDemoMode) {
        const updated = demoStore.setAssignments(assignKec, selectedAssignNpsns);
        setAssignedNpsnSet(new Set(updated));
        await loadMonitoredSchools(filterKec);
        showToast("Daftar lembaga binaan (Demo) berhasil disimpan.", "success");
        return;
      }
      const res = await apiFetch<{
        message: string;
        assignedSchools: Array<{ npsn: string; kecamatan: string }>;
      }>("/api/schools/assignments", {
        method: "PUT",
        body: JSON.stringify({ kecamatan: assignKec, schoolNpsns: selectedAssignNpsns }),
      });
      setAssignedNpsnSet(new Set(res.assignedSchools.map((s) => s.npsn)));
      await loadMonitoredSchools(filterKec);
      showToast(res.message, "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan lembaga binaan.",
        "error"
      );
    } finally {
      setSavingAssignments(false);
    }
  };

  // AI Analysis Handler
  const handleRunAnalysis = async () => {
    if (!record || isPengawas) return;
    setIsAnalyzing(true);
    try {
      if (isDemoMode) {
        demoStore.saveRecord(record);
        const analyzed = demoStore.runAnalysis(record.npsn, record.academicYear);
        setRecord(analyzed);
        showToast("Analisis AI (Demo Sandbox) & 6 Rekomendasi Aksi dibuat!", "success");
        return;
      }

      const res = await apiFetch<{
        diagnosis: string;
        provider: string;
        generatedAt: string;
        updatedAt: string;
        checklist: ChecklistItem[];
      }>("/api/analyze", {
        method: "POST",
        body: JSON.stringify({
          npsn: record.npsn,
          academicYear: record.academicYear,
          scoresBind: record.scoresBind,
          scoresMtk: record.scoresMtk,
          kktpBind: record.kktpBind,
          kktpMtk: record.kktpMtk,
        }),
      });

      setRecord((prev) =>
        prev
          ? {
              ...prev,
              aiDiagnosis: res.diagnosis,
              aiProvider: res.provider,
              aiGeneratedAt: res.generatedAt,
              updatedAt: res.updatedAt,
              checklist: res.checklist,
            }
          : prev
      );
      setSyncStatus("saved");
      showToast(
        `Analisis AI (${res.provider}) & rekomendasi aksi berhasil dibuat!`,
        "success"
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menjalankan analisis AI.",
        "error"
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Optimistic UI Checklist Toggle
  const handleToggleChecklist = async (item: ChecklistItem) => {
    if (!record || isPengawas) return;
    const prevChecklist = record.checklist;
    const optimistic = prevChecklist.map((c) =>
      c.id === item.id ? { ...c, isDone: !c.isDone } : c
    );
    setRecord({ ...record, checklist: optimistic });

    try {
      if (isDemoMode) {
        demoStore.saveRecord({ ...record, checklist: optimistic });
        showToast("Progres ceklis (Demo) diperbarui!", "success");
        return;
      }

      const res = await apiFetch<{ item: ChecklistItem }>(
        `/api/records/${encodeURIComponent(record.npsn)}/checklists/${encodeURIComponent(item.id)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ isDone: !item.isDone }),
        }
      );

      setRecord((curr) =>
        curr
          ? {
              ...curr,
              checklist: curr.checklist.map((c) => (c.id === item.id ? res.item : c)),
            }
          : curr
      );
      showToast("Progres ceklis rekomendasi diperbarui & tersinkron!", "success");
    } catch (err) {
      setRecord((curr) => (curr ? { ...curr, checklist: prevChecklist } : curr));
      showToast(
        err instanceof Error ? err.message : "Gagal memperbarui ceklis.",
        "error"
      );
    }
  };

  const handleAddManualChecklist = async () => {
    if (!record || isPengawas) return;
    try {
      if (isDemoMode) {
        const newItem: ChecklistItem = {
          id: `demo-manual-${Date.now()}`,
          title: "Tindak lanjut baru",
          description: "Tuliskan langkah tindak lanjut yang direncanakan.",
          plannedDate: "",
          isDone: false,
          source: "manual",
          sortOrder: record.checklist.length + 1,
        };
        const next = { ...record, checklist: [...record.checklist, newItem] };
        demoStore.saveRecord(next);
        setRecord(next);
        return;
      }

      const res = await apiFetch<{ item: ChecklistItem }>(
        `/api/records/${encodeURIComponent(record.npsn)}/checklists`,
        {
          method: "POST",
          body: JSON.stringify({
            academicYear: record.academicYear,
            title: "Tindak lanjut baru",
            description: "Tuliskan langkah tindak lanjut yang direncanakan.",
            plannedDate: null,
          }),
        }
      );

      setRecord((curr) =>
        curr ? { ...curr, checklist: [...curr.checklist, res.item] } : curr
      );
      showToast("Item tindak lanjut manual ditambahkan.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menambah tindak lanjut.",
        "error"
      );
    }
  };

  const handleSaveChecklistItem = async (
    itemId: string,
    payload: { title: string; description: string; plannedDate: string }
  ) => {
    if (!record || isPengawas) return;
    try {
      if (isDemoMode) {
        const updatedList = record.checklist.map((c) =>
          c.id === itemId ? { ...c, ...payload } : c
        );
        const next = { ...record, checklist: updatedList };
        demoStore.saveRecord(next);
        setRecord(next);
        showToast("Perubahan aksi (Demo) tersimpan.", "success");
        return;
      }

      const res = await apiFetch<{ item: ChecklistItem }>(
        `/api/records/${encodeURIComponent(record.npsn)}/checklists/${encodeURIComponent(itemId)}`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        }
      );
      setRecord((curr) =>
        curr
          ? {
              ...curr,
              checklist: curr.checklist.map((c) => (c.id === itemId ? res.item : c)),
            }
          : curr
      );
      showToast("Tindak lanjut, rekomendasi, dan waktu rencana tersimpan.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan perubahan aksi.",
        "error"
      );
    }
  };

  const handleDeleteChecklistItem = async (itemId: string) => {
    if (!record || isPengawas) return;
    const prevList = record.checklist;
    const filtered = prevList.filter((c) => c.id !== itemId);
    setRecord({ ...record, checklist: filtered });
    try {
      if (isDemoMode) {
        demoStore.saveRecord({ ...record, checklist: filtered });
        showToast("Tindak lanjut dihapus.", "info");
        return;
      }
      await apiFetch(
        `/api/records/${encodeURIComponent(record.npsn)}/checklists/${encodeURIComponent(itemId)}`,
        { method: "DELETE" }
      );
      showToast("Tindak lanjut berhasil dihapus.", "success");
    } catch (err) {
      setRecord((curr) => (curr ? { ...curr, checklist: prevList } : curr));
      showToast(
        err instanceof Error ? err.message : "Gagal menghapus tindak lanjut.",
        "error"
      );
    }
  };

  const handleSaveNotes = async (notes: string) => {
    if (!record) return;
    setIsSavingNotes(true);
    try {
      if (isDemoMode) {
        const next = { ...record, supervisorNotes: notes };
        demoStore.saveRecord(next);
        setRecord(next);
        showToast("Catatan supervisi/refleksi (Demo) berhasil disimpan!", "success");
        return;
      }
      const res = await apiFetch<{ updatedAt: string; message: string }>(
        `/api/records/${encodeURIComponent(record.npsn)}/notes`,
        {
          method: "PATCH",
          body: JSON.stringify({ academicYear: record.academicYear, notes }),
        }
      );
      setRecord((curr) =>
        curr ? { ...curr, supervisorNotes: notes, updatedAt: res.updatedAt } : curr
      );
      showToast(res.message, "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan catatan supervisi.",
        "error"
      );
    } finally {
      setIsSavingNotes(false);
    }
  };

  if (!user) return null;

  const bindStats = calculateSubjectStats(BIND_STRUCTURE, record?.scoresBind || {});
  const mtkStats = calculateSubjectStats(MTK_STRUCTURE, record?.scoresMtk || {});
  const activeAvgs = [bindStats.overallAvg, mtkStats.overallAvg].filter((v) => v > 0);
  const totalAvg =
    activeAvgs.length > 0
      ? activeAvgs.reduce((a, b) => a + b, 0) / activeAvgs.length
      : 0;
  const doneChecklist = (record?.checklist || []).filter((c) => c.isDone).length;
  const totalChecklist = (record?.checklist || []).length;
  const actionPct =
    totalChecklist > 0 ? Math.round((doneChecklist / totalChecklist) * 100) : 0;

  const syncBadge = () => {
    if (isDemoMode) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900">
          <Sparkles className="w-3 h-3" /> Mode Simulasi Lokal
        </span>
      );
    }
    if (syncStatus === "saving") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900">
          <Loader2 className="w-3 h-3 animate-spin" /> Menyimpan...
        </span>
      );
    }
    if (syncStatus === "dirty") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">
          Menunggu auto-save...
        </span>
      );
    }
    if (syncStatus === "error") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800">
          <CloudOff className="w-3 h-3" /> Gagal Sinkron
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
        <CheckCircle2 className="w-3 h-3" /> Tersinkron Cloud
      </span>
    );
  };

  return (
    <>
      <section className="no-print space-y-5 safe-bottom-pad sm:pb-6">
        {/* Pemilih Tahun Ajaran */}
        <div className="bg-white rounded-2xl border border-red-200 shadow-sm p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold text-slate-800">Tahun Ajaran Aktif</p>
            <p className="text-[11px] text-slate-500">
              Data nilai, KKTP, dan tindak lanjut dipisahkan per tahun ajaran.
            </p>
          </div>
          <select
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value as AcademicYear)}
            className="w-full sm:w-56 px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-sdred-800"
          >
            {ACADEMIC_YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        {/* Banner Mode Demo Terisolasi */}
        {isDemoMode && (
          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2.5">
              <span className="p-2 rounded-xl bg-amber-400 text-red-950 shrink-0">
                <Sparkles className="w-4 h-4" />
              </span>
              <div>
                <span className="text-xs font-extrabold text-amber-950 uppercase block">
                  Mode Simulasi / Demo Terisolasi Aktif
                </span>
                <p className="text-xs text-amber-900">
                  Berjalan murni di memori browser tanpa menulis ke database produksi Supabase.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={switchDemoRole}
              className="px-3 py-2 rounded-xl bg-sdred-700 hover:bg-sdred-800 text-white text-xs font-bold shadow-sm transition cursor-pointer self-end sm:self-center"
            >
              {user.role === "lembaga" ? "Ganti ke Demo Pengawas" : "Ganti ke Demo Lembaga"}
            </button>
          </div>
        )}

        {/* Panel Kontrol Pengawas & Admin */}
        {isSupervisorOrAdmin && (
          <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-red-200 bg-gradient-to-r from-red-50/80 via-white to-amber-50/40">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-sdred-700 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                  <Eye className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm sm:text-base font-extrabold text-slate-900 font-display">
                      {user.role === "admin"
                        ? "Panel Pemantauan Administrator Bidang SD"
                        : "Panel Pemantauan Pengawas SD"}
                    </h2>
                    <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 rounded-full">
                      Sinkronisasi Real-time
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Pilih Satuan Pendidikan (Lembaga SD) untuk memantau capaian indikator TKA dan progres rekomendasi aksi.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 min-w-0 lg:min-w-[460px]">
                <select
                  value={filterKec}
                  onChange={(e) => {
                    const nextKec = e.target.value;
                    setFilterKec(nextKec);
                    loadMonitoredSchools(nextKec);
                  }}
                  className="px-3 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-700 focus:ring-2 focus:ring-sdred-600 outline-none"
                >
                  <option value="ALL">Semua Kecamatan (20 Kec.)</option>
                  {KECAMATAN_NGANJUK.map((k) => (
                    <option key={k} value={k}>
                      Kec. {k}
                    </option>
                  ))}
                </select>
                <select
                  value={activeNpsn}
                  onChange={(e) => setActiveNpsn(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 bg-white border-2 border-sdred-600 rounded-xl text-xs sm:text-sm font-extrabold text-slate-800 focus:ring-2 focus:ring-sdred-600 outline-none shadow-sm"
                >
                  <option value="">
                    -- Pilih Lembaga SD ({monitoredSchools.length} Sekolah) --
                  </option>
                  {monitoredSchools.map((s) => (
                    <option key={s.npsn} value={s.npsn}>
                      {s.schoolName} (NPSN: {s.npsn} • Kec. {s.kecamatan})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Panel Pengaturan Lembaga Binaan Pengawas */}
        {isPengawas && (
          <div className="bg-white rounded-2xl p-4 border border-amber-200 shadow-sm space-y-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Pengaturan Lembaga Binaan Pengawas
              </h3>
              <p className="text-xs text-slate-500">
                Pilih kecamatan terlebih dahulu. Daftar lembaga di bawah hanya menampilkan sekolah pada kecamatan tersebut.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Kecamatan</label>
                <select
                  value={assignKec}
                  onChange={(e) => setAssignKec(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="">-- Pilih Kecamatan --</option>
                  {KECAMATAN_NGANJUK.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Lembaga binaan (tahan Ctrl/Shift untuk pilih lebih dari satu)
                </label>
                <select
                  multiple
                  size={4}
                  value={selectedAssignNpsns}
                  onChange={(e) =>
                    setSelectedAssignNpsns(
                      Array.from(e.target.selectedOptions).map((o) => o.value)
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  {assignableSchools.map((s) => (
                    <option key={s.npsn} value={s.npsn}>
                      {s.schoolName} ({s.npsn})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <button
                type="button"
                disabled={savingAssignments}
                onClick={handleSaveSupervisorAssignments}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer"
              >
                {savingAssignments ? "Menyimpan..." : "Simpan Lembaga Binaan"}
              </button>
              <span className="text-xs text-slate-500">
                {assignableSchools.length} lembaga tersedia pada kecamatan {assignKec || "yang dipilih"}.
              </span>
            </div>
          </div>
        )}

        {/* Ringkasan Statistik Lembaga Aktif */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-red-100">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 sm:pb-5 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-1 rounded-lg bg-red-100 text-sdred-900 text-xs font-extrabold">
                  NPSN: {record?.npsn || "-"}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-sdred-600" />
                  Kec. {record?.kecamatan || "-"}
                </span>
                {syncBadge()}
                <span className="text-[11px] text-slate-500 italic">
                  {record?.updatedAt
                    ? `Diperbarui: ${new Date(record.updatedAt).toLocaleString("id-ID")}`
                    : "Belum ada pembaruan"}
                </span>
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 font-display mt-2">
                {loadingRecord
                  ? "Memuat Data Lembaga..."
                  : record?.schoolName || "Pilih Lembaga SD untuk Dipantau"}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {record && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-sdred-700" />
                  <span>Cetak Laporan Analisis TKA</span>
                </button>
              )}

              {canEditScoresAndKktp && record && (
                <>
                  <button
                    type="button"
                    onClick={handleFillDemoScores}
                    className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl border border-red-200 bg-red-50/50 hover:bg-red-100 text-sdred-800 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Wand2 className="w-3.5 h-3.5 text-sdred-600" />
                    <span>Isi Nilai Simulasi</span>
                  </button>
                  <button
                    type="button"
                    disabled={syncStatus === "saving"}
                    onClick={() => persistScoresAndKktp(record, true)}
                    className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-sdred-700 hover:bg-sdred-800 disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold shadow-sm transition flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                  >
                    <Save className="w-4 h-4" />
                    <span>{syncStatus === "saving" ? "Menyimpan..." : "Simpan ke Database"}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-4 sm:pt-5">
            <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-red-50 to-rose-50/70 border border-red-100">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] sm:text-xs font-extrabold text-sdred-900 uppercase">
                  Rata B. Indonesia
                </span>
                <BookOpen className="w-4 h-4 text-sdred-600 shrink-0" />
              </div>
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-xl sm:text-3xl font-extrabold text-slate-900 font-display">
                  {bindStats.overallAvg.toFixed(2)}
                </span>
                <span className="text-[10px] sm:text-xs font-bold text-sdred-700">
                  {
                    getPredikat(
                      bindStats.filledCount > 0 ? bindStats.overallAvg : "",
                      record?.kktpBind ?? 70
                    ).label
                  }
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1">
                {bindStats.filledCount}/30 Indikator Terisi
              </p>
            </div>

            <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50/70 border border-amber-200/70">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] sm:text-xs font-extrabold text-amber-900 uppercase">
                  Rata Matematika
                </span>
                <Calculator className="w-4 h-4 text-amber-600 shrink-0" />
              </div>
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-xl sm:text-3xl font-extrabold text-slate-900 font-display">
                  {mtkStats.overallAvg.toFixed(2)}
                </span>
                <span className="text-[10px] sm:text-xs font-bold text-amber-700">
                  {
                    getPredikat(
                      mtkStats.filledCount > 0 ? mtkStats.overallAvg : "",
                      record?.kktpMtk ?? 70
                    ).label
                  }
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1">
                {mtkStats.filledCount}/30 Indikator Terisi
              </p>
            </div>

            <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-stone-100 border border-slate-200">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] sm:text-xs font-extrabold text-slate-700 uppercase">
                  Rata Gabungan
                </span>
                <BarChart3 className="w-4 h-4 text-slate-600 shrink-0" />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl sm:text-3xl font-extrabold text-slate-900 font-display">
                  {totalAvg.toFixed(2)}
                </span>
                <span className="text-[10px] sm:text-xs font-semibold text-slate-500">/ 100</span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1">Skor total lembaga</p>
            </div>

            <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50/70 border border-emerald-200/70">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] sm:text-xs font-extrabold text-emerald-900 uppercase">
                  Progres Aksi AI
                </span>
                <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
              </div>
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-xl sm:text-3xl font-extrabold text-slate-900 font-display">
                  {actionPct}%
                </span>
                <span className="text-[10px] sm:text-xs font-bold text-emerald-700">
                  ({doneChecklist}/{totalChecklist})
                </span>
              </div>
              <div className="w-full bg-emerald-200/80 h-1.5 rounded-full mt-2 overflow-hidden">
                <div
                  className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${actionPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Navigasi Tab Desktop */}
        <div className="hidden sm:flex bg-white p-1.5 rounded-2xl shadow-sm border border-red-100 flex-wrap gap-1.5">
          {(
            [
              { id: "bind", label: "1. B. Indonesia (30)", icon: BookOpen, show: true },
              { id: "mtk", label: "2. Matematika (30)", icon: Calculator, show: true },
              { id: "ai", label: "3. Analisis AI & Ceklis", icon: Sparkles, show: true },
              {
                id: "rekap",
                label: "4. Rekap Lembaga",
                icon: LayoutGrid,
                show: isSupervisorOrAdmin,
              },
              {
                id: "admin",
                label: "5. Manajemen Akun & Audit",
                icon: ShieldCheck,
                show: isAdmin,
              },
            ] as const
          )
            .filter((t) => t.show)
            .map((t) => {
              const Icon = t.icon;
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`flex-1 min-w-[150px] py-2.5 px-3.5 rounded-xl text-xs lg:text-sm font-extrabold flex items-center justify-center gap-2 transition cursor-pointer ${
                    isActive
                      ? "bg-sdred-700 text-white shadow-sm"
                      : "text-slate-600 hover:bg-red-50 font-bold"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
        </div>

        {/* Pengaturan KKTP (Tampil di tab nilai & AI) */}
        {record && (activeTab === "bind" || activeTab === "mtk" || activeTab === "ai") && (
          <section className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-4 sm:p-5 space-y-3">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                KKTP — Kriteria Ketercapaian Tujuan Pembelajaran
              </h3>
              <p className="text-xs text-slate-500">
                KKTP ditetapkan oleh masing-masing lembaga. Nilai di bawah KKTP otomatis masuk daftar perlu intervensi. Pengawas hanya dapat melihat.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-bold text-slate-700">
                KKTP Bahasa Indonesia (0–100)
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  disabled={!canEditScoresAndKktp}
                  value={record.kktpBind}
                  onChange={(e) => handleKktpChange("bind", e.target.value)}
                  className="block w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-300 text-sm disabled:bg-slate-100"
                />
              </label>
              <label className="text-xs font-bold text-slate-700">
                KKTP Matematika (0–100)
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  disabled={!canEditScoresAndKktp}
                  value={record.kktpMtk}
                  onChange={(e) => handleKktpChange("mtk", e.target.value)}
                  className="block w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-300 text-sm disabled:bg-slate-100"
                />
              </label>
            </div>
            <p className="text-[11px] text-slate-500">
              {canEditScoresAndKktp
                ? "KKTP disimpan otomatis per tahun ajaran."
                : "KKTP ditetapkan oleh Lembaga. Akun Pengawas hanya memiliki akses lihat."}
            </p>
          </section>
        )}

        {/* Konten Tab Aktif */}
        {activeTab === "bind" && record && (
          <IndicatorTable
            subject="bind"
            npsn={record.npsn}
            academicYear={academicYear}
            scores={record.scoresBind}
            kktp={record.kktpBind}
            isReadOnly={!canEditScoresAndKktp}
            onScoreChange={(indNo, val) => handleScoreChange("bind", indNo, val)}
            onBulkImportScores={(imp) => handleBulkImport("bind", imp)}
          />
        )}

        {activeTab === "mtk" && record && (
          <IndicatorTable
            subject="mtk"
            npsn={record.npsn}
            academicYear={academicYear}
            scores={record.scoresMtk}
            kktp={record.kktpMtk}
            isReadOnly={!canEditScoresAndKktp}
            onScoreChange={(indNo, val) => handleScoreChange("mtk", indNo, val)}
            onBulkImportScores={(imp) => handleBulkImport("mtk", imp)}
          />
        )}

        {activeTab === "ai" && record && (
          <AiAnalysisPanel
            record={record}
            role={user.role}
            isAnalyzing={isAnalyzing}
            isSavingNotes={isSavingNotes}
            onRunAnalysis={handleRunAnalysis}
            onToggleChecklist={handleToggleChecklist}
            onAddManualChecklist={handleAddManualChecklist}
            onSaveChecklistItem={handleSaveChecklistItem}
            onDeleteChecklistItem={handleDeleteChecklistItem}
            onSaveNotes={handleSaveNotes}
          />
        )}

        {activeTab === "rekap" && isSupervisorOrAdmin && (
          <RekapPanel
            role={user.role}
            isDemoMode={isDemoMode}
            academicYear={academicYear}
            onMonitorSchool={(npsn) => {
              setActiveNpsn(npsn);
              setActiveTab("bind");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}

        {activeTab === "admin" && isAdmin && <AdminPanel />}
      </section>

      <MobileBottomNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        showRekap={isSupervisorOrAdmin}
        showAdmin={isAdmin}
      />

      {record && <PrintReport record={record} />}
    </>
  );
}
