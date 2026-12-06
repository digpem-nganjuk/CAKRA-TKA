import React, { useRef } from "react";
import {
  BIND_STRUCTURE,
  MTK_STRUCTURE,
  calculateSubjectStats,
  getPredikat,
  type AcademicYear,
  type ScoreMap,
} from "../../shared/masterData";
import {
  downloadExcelTemplate,
  exportScoresExcel,
  parseImportedScoresExcel,
} from "../lib/excel";
import { useToast } from "../context/ToastContext";

interface IndicatorTableProps {
  subject: "bind" | "mtk";
  npsn: string;
  academicYear: AcademicYear;
  scores: ScoreMap;
  kktp: number;
  isReadOnly: boolean;
  onScoreChange: (indNo: number, value: number | "") => void;
  onBulkImportScores: (imported: ScoreMap) => void;
}

export function IndicatorTable({
  subject,
  npsn,
  academicYear,
  scores,
  kktp,
  isReadOnly,
  onScoreChange,
  onBulkImportScores,
}: IndicatorTableProps) {
  const { showToast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const structure = subject === "bind" ? BIND_STRUCTURE : MTK_STRUCTURE;
  const stats = calculateSubjectStats(structure, scores);
  const isBind = subject === "bind";

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { scores: imported, count } = await parseImportedScoresExcel(file);
      onBulkImportScores(imported);
      showToast(
        `${count} nilai ${isBind ? "Bahasa Indonesia" : "Matematika"} berhasil diimpor.`,
        "success"
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "File Excel tidak dapat dibaca.",
        "error"
      );
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-red-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3.5">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 font-display">
              Capaian Rata-Rata per Elemen — {isBind ? "Bahasa Indonesia" : "Matematika"}
            </h3>
            <p className="text-xs text-slate-500">
              Input skor rata-rata satuan pendidikan (0 - 100) pada setiap nomor indikator.
            </p>
          </div>
          <span
            className={`text-[11px] font-bold px-3 py-1 rounded-full border self-start ${
              isBind
                ? "bg-red-50 text-sdred-800 border-red-200"
                : "bg-amber-50 text-amber-800 border-amber-200"
            }`}
          >
            3 Elemen • 30 Indikator
          </span>
        </div>

        <div className="flex flex-wrap gap-2 mt-3 mb-4">
          <button
            type="button"
            onClick={() => downloadExcelTemplate(subject, academicYear)}
            className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
          >
            Unduh Template Excel
          </button>
          {!isReadOnly && (
            <>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className={`px-3 py-2 rounded-lg text-white text-xs font-bold transition cursor-pointer ${
                  isBind ? "bg-red-700 hover:bg-red-800" : "bg-amber-600 hover:bg-amber-700"
                }`}
              >
                Impor Nilai Excel
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={handleFileChange}
              />
            </>
          )}
          <button
            type="button"
            onClick={() => exportScoresExcel(subject, npsn, academicYear, scores)}
            className="px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition cursor-pointer"
          >
            Ekspor Nilai Excel
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {stats.elements.map((el) => {
            const pred = getPredikat(el.scores.length > 0 ? el.avg : "", kktp);
            return (
              <div
                key={el.name}
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-2 ${
                  isBind
                    ? "bg-red-50/60 border-red-100"
                    : "bg-amber-50/60 border-amber-200/70"
                }`}
              >
                <div className="min-w-0">
                  <span
                    className={`block text-[10px] font-bold uppercase ${
                      isBind ? "text-sdred-700" : "text-amber-800"
                    }`}
                  >
                    Elemen {isBind ? "B. Indonesia" : "Matematika"}
                  </span>
                  <span className="block text-xs sm:text-sm font-extrabold text-slate-800 truncate">
                    {el.name}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className={`text-base sm:text-lg font-extrabold ${
                      isBind ? "text-sdred-900" : "text-amber-950"
                    }`}
                  >
                    {el.avg.toFixed(1)}
                  </span>
                  <span className="block text-[10px] font-semibold text-slate-500">
                    {pred.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-red-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                className={`border-b text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider ${
                  isBind
                    ? "bg-red-50/90 border-red-100 text-sdred-950"
                    : "bg-amber-50/90 border-amber-200/70 text-amber-950"
                }`}
              >
                <th className="py-3 px-2.5 sm:px-4 w-10 sm:w-14 text-center">No</th>
                <th className="py-3 px-2.5 sm:px-4 w-24 sm:w-32">Level</th>
                <th className="py-3 px-2.5 sm:px-4">
                  {isBind
                    ? "Uraian Elemen / Subelemen / Indikator Kompetensi"
                    : "Uraian Elemen / Subelemen / Kompetensi / Indikator"}
                </th>
                <th className="py-3 px-2.5 sm:px-4 w-28 sm:w-36 text-center">Skor (0-100)</th>
                <th className="py-3 px-2.5 sm:px-4 w-28 sm:w-32 text-center">Kategori</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {structure.map((row) => {
                if (row.level === "Elemen") {
                  return (
                    <tr key={`el-${row.no}`} className="bg-sdred-900 text-white">
                      <td className="py-2.5 px-3 text-center font-extrabold text-xs">{row.no}</td>
                      <td className="py-2.5 px-3 font-extrabold text-[11px] uppercase tracking-wider text-amber-300">
                        ELEMEN
                      </td>
                      <td colSpan={3} className="py-2.5 px-3 font-extrabold text-xs sm:text-sm">
                        {row.name}
                      </td>
                    </tr>
                  );
                }

                if (row.level === "Subelemen") {
                  return (
                    <tr key={`sub-${row.no}`} className="bg-red-50/80 text-sdred-950">
                      <td className="py-2 px-3 text-center font-bold text-xs text-slate-500">
                        {row.no}
                      </td>
                      <td className="py-2 px-3 font-bold text-[11px] uppercase text-sdred-700">
                        Subelemen
                      </td>
                      <td colSpan={3} className="py-2 px-3 font-bold text-xs sm:text-sm">
                        {row.name}
                      </td>
                    </tr>
                  );
                }

                if (row.level === "Kompetensi") {
                  return (
                    <tr key={`komp-${row.no}`} className="bg-amber-50/50 text-slate-700">
                      <td className="py-2 px-3 text-center text-xs text-slate-400">{row.no}</td>
                      <td className="py-2 px-3 font-semibold text-[11px] uppercase text-amber-800">
                        Kompetensi
                      </td>
                      <td colSpan={3} className="py-2 px-3 text-xs italic leading-relaxed">
                        {row.name}
                      </td>
                    </tr>
                  );
                }

                const indNo = row.indNo!;
                const raw = scores[String(indNo)];
                const val = raw === undefined || raw === null ? "" : raw;
                const pred = getPredikat(val, kktp);

                return (
                  <tr key={`ind-${row.no}`} className="hover:bg-red-50/30 transition">
                    <td className="py-2.5 px-2.5 sm:px-4 text-center text-xs font-semibold text-slate-500">
                      {row.no}
                    </td>
                    <td className="py-2.5 px-2.5 sm:px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-slate-100 text-slate-700">
                        Indikator #{indNo}
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 sm:px-4 text-xs sm:text-sm text-slate-800 leading-snug">
                      {row.name}
                    </td>
                    <td className="py-2.5 px-2.5 sm:px-4 text-center">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.01"
                        disabled={isReadOnly}
                        value={val}
                        onChange={(e) => {
                          const s = e.target.value;
                          if (s === "") {
                            onScoreChange(indNo, "");
                            return;
                          }
                          let n = parseFloat(s);
                          if (Number.isNaN(n)) {
                            onScoreChange(indNo, "");
                            return;
                          }
                          if (n < 0) n = 0;
                          if (n > 100) n = 100;
                          onScoreChange(indNo, n);
                        }}
                        placeholder="0-100"
                        className="w-20 sm:w-24 text-center py-1.5 px-2 rounded-xl border border-slate-300 font-extrabold text-sm focus:ring-2 focus:ring-sdred-600 focus:border-transparent outline-none disabled:bg-slate-100 disabled:text-slate-600"
                      />
                    </td>
                    <td className="py-2.5 px-2.5 sm:px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-extrabold ${pred.badgeClass}`}
                      >
                        {pred.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
