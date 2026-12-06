import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Download, RefreshCw, Search } from "lucide-react";
import { KECAMATAN_NGANJUK, type AcademicYear } from "../../shared/masterData";
import { apiFetch } from "../lib/api";
import { demoStore } from "../lib/demoStore";
import { exportKabupatenRekapExcel, type KabupatenExportRow } from "../lib/excel";
import { useToast } from "../context/ToastContext";
import type { RekapSchoolRow, UserRole } from "../types";

interface RekapPanelProps {
  role: UserRole;
  isDemoMode: boolean;
  academicYear: AcademicYear;
  onMonitorSchool: (npsn: string) => void;
}

export function RekapPanel({
  role,
  isDemoMode,
  academicYear,
  onMonitorSchool,
}: RekapPanelProps) {
  const { showToast } = useToast();

  const [items, setItems] = useState<RekapSchoolRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [kecamatan, setKecamatan] = useState("ALL");
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(searchInput.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchRekap = useCallback(async () => {
    setIsLoading(true);
    try {
      if (isDemoMode) {
        const all = demoStore.getRekap(academicYear, debouncedSearch, kecamatan);
        setItems(all);
        setTotal(all.length);
        setTotalPages(1);
        return;
      }

      const params = new URLSearchParams({
        page: String(page),
        limit: "15",
        year: academicYear,
        kecamatan,
        search: debouncedSearch,
      });

      const res = await apiFetch<{
        items: RekapSchoolRow[];
        total: number;
        page: number;
        totalPages: number;
      }>(`/api/schools/rekap?${params.toString()}`);

      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memuat rekap lembaga.",
        "error"
      );
    } finally {
      setIsLoading(false);
    }
  }, [isDemoMode, academicYear, debouncedSearch, kecamatan, page, showToast]);

  useEffect(() => {
    fetchRekap();
  }, [fetchRekap]);

  const handleExportKabupaten = async () => {
    if (role !== "admin" || isDemoMode) return;
    setIsExporting(true);
    try {
      const params = new URLSearchParams({ year: academicYear, kecamatan });
      const res = await apiFetch<{ academicYear: string; rows: KabupatenExportRow[] }>(
        `/api/admin/export-rekap?${params.toString()}`
      );
      exportKabupatenRekapExcel(res.academicYear, res.rows);
      showToast(`Berhasil mengekspor ${res.rows.length} satuan pendidikan ke Excel.`, "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal mengekspor rekap kabupaten.",
        "error"
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-red-100 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 font-display">
            Rekapitulasi Capaian &amp; Progres Aksi Lembaga SD
          </h3>
          <p className="text-xs text-slate-500">
            Pencarian dan paginasi berbasis server untuk performa optimal ({academicYear}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {role === "admin" && !isDemoMode && (
            <button
              type="button"
              disabled={isExporting}
              onClick={handleExportKabupaten}
              className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting ? "Mengekspor..." : "Ekspor Rekap Kabupaten (Excel)"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={fetchRekap}
            className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-sdred-800 border border-red-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <span className="text-xs font-extrabold px-3.5 py-2 rounded-xl bg-sdred-700 text-white">
            Total: {total} SD
          </span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-7 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari berdasarkan NPSN atau Nama Sekolah..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-sdred-600 outline-none"
          />
        </div>
        <div className="sm:col-span-5">
          <select
            value={kecamatan}
            onChange={(e) => {
              setPage(1);
              setKecamatan(e.target.value);
            }}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-slate-700 focus:bg-white focus:ring-2 focus:ring-sdred-600 outline-none"
          >
            <option value="ALL">Semua Kecamatan (20 Kec.)</option>
            {KECAMATAN_NGANJUK.map((k) => (
              <option key={k} value={k}>
                Kec. {k}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabel Rekap */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-red-50 border-b border-red-100 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-sdred-950">
              <th className="py-3 px-3.5">NPSN</th>
              <th className="py-3 px-3.5">Nama Satuan Pendidikan</th>
              <th className="py-3 px-3.5">Kecamatan</th>
              <th className="py-3 px-3.5 text-center">Rata B.Indo</th>
              <th className="py-3 px-3.5 text-center">Rata MTK</th>
              <th className="py-3 px-3.5 text-center">Indikator Terendah</th>
              <th className="py-3 px-3.5 text-center">Progres Ceklis AI</th>
              <th className="py-3 px-3.5 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-xs text-slate-400">
                  Memuat data lembaga...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-xs text-slate-400">
                  {role === "pengawas"
                    ? "Belum ada lembaga binaan yang cocok dengan filter, atau pilih lembaga binaan di Panel Pengaturan di atas."
                    : "Tidak ada satuan pendidikan yang cocok dengan pencarian."}
                </td>
              </tr>
            ) : (
              items.map((s) => (
                <tr key={s.npsn} className="hover:bg-red-50/40 transition">
                  <td className="py-3 px-3.5 font-mono text-xs font-bold text-slate-700">
                    {s.npsn}
                  </td>
                  <td className="py-3 px-3.5 font-extrabold text-xs sm:text-sm text-slate-900">
                    {s.schoolName}
                  </td>
                  <td className="py-3 px-3.5 text-xs text-slate-600">Kec. {s.kecamatan}</td>
                  <td className="py-3 px-3.5 text-center font-extrabold text-xs text-sdred-800">
                    {s.avgBind.toFixed(1)}
                  </td>
                  <td className="py-3 px-3.5 text-center font-extrabold text-xs text-amber-800">
                    {s.avgMtk.toFixed(1)}
                  </td>
                  <td className="py-3 px-3.5 text-center text-xs">
                    {s.lowestIndicator ? (
                      <span className="px-2 py-1 rounded-lg bg-red-100 text-sdred-900 font-bold">
                        {s.lowestIndicator.subject.substring(0, 4)} #{s.lowestIndicator.indNo} (
                        {s.lowestIndicator.score.toFixed(0)})
                      </span>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                  <td className="py-3 px-3.5 text-center">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                        s.checklistPct === 100 && s.checklistTotal > 0
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {s.checklistPct}% ({s.checklistDone}/{s.checklistTotal})
                    </span>
                  </td>
                  <td className="py-3 px-3.5 text-center">
                    <button
                      type="button"
                      onClick={() => onMonitorSchool(s.npsn)}
                      className="px-3 py-1.5 rounded-xl bg-sdred-700 hover:bg-sdred-800 text-white text-xs font-bold shadow-sm transition cursor-pointer"
                    >
                      Pantau Detail
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
          <span className="text-slate-500">
            Halaman <strong>{page}</strong> dari <strong>{totalPages}</strong> ({total} lembaga)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-300 disabled:opacity-40 font-bold flex items-center gap-1 hover:bg-slate-50 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Sebelumnya</span>
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-300 disabled:opacity-40 font-bold flex items-center gap-1 hover:bg-slate-50 cursor-pointer"
            >
              <span>Berikutnya</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
