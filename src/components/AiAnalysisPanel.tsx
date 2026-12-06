import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BrainCircuit,
  Cpu,
  ListChecks,
  Loader2,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  getInterventionIndicators,
  getLowestIndicators,
} from "../../shared/masterData";
import type { ChecklistItem, TkaRecord, UserRole } from "../types";
import { ElementChart } from "./ElementChart";

interface AiAnalysisPanelProps {
  record: TkaRecord;
  role: UserRole;
  isAnalyzing: boolean;
  isSavingNotes: boolean;
  onRunAnalysis: () => Promise<void>;
  onToggleChecklist: (item: ChecklistItem) => Promise<void>;
  onAddManualChecklist: () => Promise<void>;
  onSaveChecklistItem: (
    itemId: string,
    payload: { title: string; description: string; plannedDate: string }
  ) => Promise<void>;
  onDeleteChecklistItem: (itemId: string) => Promise<void>;
  onSaveNotes: (notes: string) => Promise<void>;
}

export function AiAnalysisPanel({
  record,
  role,
  isAnalyzing,
  isSavingNotes,
  onRunAnalysis,
  onToggleChecklist,
  onAddManualChecklist,
  onSaveChecklistItem,
  onDeleteChecklistItem,
  onSaveNotes,
}: AiAnalysisPanelProps) {
  const isPengawas = role === "pengawas";
  const interventions = getInterventionIndicators(
    record.scoresBind,
    record.scoresMtk,
    record.kktpBind,
    record.kktpMtk
  );
  const lowest = getLowestIndicators(record.scoresBind, record.scoresMtk, 5);

  const [notesDraft, setNotesDraft] = useState(record.supervisorNotes || "");
  const [drafts, setDrafts] = useState<
    Record<string, { title: string; description: string; plannedDate: string }>
  >({});

  useEffect(() => {
    setNotesDraft(record.supervisorNotes || "");
  }, [record.npsn, record.academicYear, record.supervisorNotes]);

  useEffect(() => {
    const next: Record<string, { title: string; description: string; plannedDate: string }> = {};
    for (const item of record.checklist) {
      next[item.id] = {
        title: item.title,
        description: item.description,
        plannedDate: item.plannedDate || "",
      };
    }
    setDrafts(next);
  }, [record.checklist]);

  const doneCount = record.checklist.filter((c) => c.isDone).length;
  const pct =
    record.checklist.length > 0
      ? Math.round((doneCount / record.checklist.length) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* Header AI */}
      <div className="bg-gradient-to-r from-sdred-950 via-sdred-800 to-red-700 rounded-3xl p-5 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-xs font-extrabold mb-3">
              <Cpu className="w-3.5 h-3.5" />
              <span>Kecerdasan Buatan Pedagogis Hybrid Bidang SD</span>
            </div>
            <h3 className="text-lg sm:text-2xl font-extrabold font-display mb-2">
              Deteksi Otomatis Indikator Terendah &amp; Rekomendasi Aksi
            </h3>
            <p className="text-xs sm:text-sm text-red-100 leading-relaxed">
              Sistem memindai seluruh 60 indikator (Bahasa Indonesia &amp; Matematika), mendiagnosis akar masalah menggunakan Gemini AI (dengan fallback mesin aturan lokal), dan menyusun ceklis rekomendasi aksi tersinkron langsung dengan Pengawas SD.
            </p>
          </div>

          {!isPengawas && (
            <div className="shrink-0">
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={onRunAnalysis}
                className="w-full sm:w-auto px-5 py-3.5 sm:px-6 sm:py-4 bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-red-950 font-extrabold rounded-2xl shadow-xl transition flex items-center justify-center gap-2.5 cursor-pointer active:scale-95"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>AI Sedang Menganalisis...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    <span>Analisa Indikator Terendah (AI)</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Daftar Indikator Di Bawah KKTP per Mapel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white rounded-2xl p-4 border border-red-200">
          <h4 className="text-sm font-extrabold text-sdred-800 mb-1">
            Bahasa Indonesia — Perlu Intervensi ({interventions.bind.length})
          </h4>
          <p className="text-[11px] text-slate-500 mb-3">
            Seluruh indikator dengan skor di bawah KKTP ({record.kktpBind}).
          </p>
          <div className="space-y-2 text-xs max-h-64 overflow-y-auto pr-1">
            {interventions.bind.length === 0 ? (
              <p className="text-emerald-700 font-semibold">
                Tidak ada indikator terisi yang berada di bawah KKTP.
              </p>
            ) : (
              interventions.bind.map((x) => (
                <div
                  key={`bi-int-${x.indNo}`}
                  className="p-2.5 rounded-lg border border-red-100 bg-red-50/50"
                >
                  <div className="flex justify-between gap-2">
                    <b>Indikator #{x.indNo}</b>
                    <b className="text-red-700">
                      {x.score.toFixed(1)} / KKTP {record.kktpBind.toFixed(1)}
                    </b>
                  </div>
                  <p className="mt-1 text-slate-700">{x.name}</p>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="bg-white rounded-2xl p-4 border border-amber-200">
          <h4 className="text-sm font-extrabold text-amber-800 mb-1">
            Matematika — Perlu Intervensi ({interventions.mtk.length})
          </h4>
          <p className="text-[11px] text-slate-500 mb-3">
            Seluruh indikator dengan skor di bawah KKTP ({record.kktpMtk}).
          </p>
          <div className="space-y-2 text-xs max-h-64 overflow-y-auto pr-1">
            {interventions.mtk.length === 0 ? (
              <p className="text-emerald-700 font-semibold">
                Tidak ada indikator terisi yang berada di bawah KKTP.
              </p>
            ) : (
              interventions.mtk.map((x) => (
                <div
                  key={`mtk-int-${x.indNo}`}
                  className="p-2.5 rounded-lg border border-amber-200 bg-amber-50/50"
                >
                  <div className="flex justify-between gap-2">
                    <b>Indikator #{x.indNo}</b>
                    <b className="text-amber-800">
                      {x.score.toFixed(1)} / KKTP {record.kktpMtk.toFixed(1)}
                    </b>
                  </div>
                  <p className="mt-1 text-slate-700">{x.name}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Grafik & Top 5 Indikator Terendah */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-red-100">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-sm sm:text-base font-extrabold text-slate-900 font-display flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-sdred-600" />
              <span>Indikator Nilai Terendah</span>
            </h4>
            <span className="text-[11px] font-bold text-sdred-700 bg-red-50 px-2.5 py-0.5 rounded-full">
              Prioritas Intervensi
            </span>
          </div>
          <div className="space-y-3">
            {lowest.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                Belum ada data skor yang diinput. Silakan isi skor indikator terlebih dahulu.
              </div>
            ) : (
              lowest.map((item, idx) => (
                <div
                  key={`${item.subject}-${item.indNo}`}
                  className="p-3 rounded-xl border border-red-100 bg-red-50/40 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="px-2 py-0.5 rounded bg-sdred-700 text-white text-[10px] font-extrabold">
                        #{idx + 1} Terendah
                      </span>
                      <span className="text-[11px] font-bold text-slate-600">
                        {item.subject} • No. {item.indNo}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-800 leading-snug">{item.name}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-lg font-extrabold text-sdred-800">
                      {item.score.toFixed(1)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-red-100 flex flex-col justify-between">
          <div>
            <h4 className="text-sm sm:text-base font-extrabold text-slate-900 font-display mb-1">
              Profil Capaian per Elemen Kompetensi
            </h4>
            <p className="text-xs text-slate-500 mb-4">
              Perbandingan rata-rata 6 elemen utama Bahasa Indonesia dan Matematika
            </p>
          </div>
          <ElementChart scoresBind={record.scoresBind} scoresMtk={record.scoresMtk} />
        </div>
      </div>

      {/* Diagnosis & Ceklis Tindak Lanjut */}
      <div className="space-y-5">
        {record.aiDiagnosis && (
          <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-red-200 bg-gradient-to-br from-white to-red-50/40">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sdred-700 text-white flex items-center justify-center shrink-0">
                  <BrainCircuit className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-extrabold text-slate-900 font-display">
                    Diagnosis Akar Masalah Pembelajaran (Hasil Analisis AI)
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    {record.aiGeneratedAt
                      ? `Dianalisis pada: ${new Date(record.aiGeneratedAt).toLocaleString("id-ID")}`
                      : "Dianalisis otomatis berdasarkan indikator terendah"}
                  </p>
                </div>
              </div>
              {record.aiProvider && (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-red-100 text-sdred-800">
                  Engine: {record.aiProvider}
                </span>
              )}
            </div>
            <div className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-white p-4 rounded-xl border border-red-100">
              {record.aiDiagnosis}
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-red-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pb-4 border-b border-slate-100 mb-5">
            <div>
              <h4 className="text-base sm:text-lg font-extrabold text-slate-900 font-display flex items-center gap-2">
                <ListChecks className="w-5 h-5 text-emerald-600" />
                <span>Ceklis Tindak Lanjut &amp; Rekomendasi Aksi</span>
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Tandai tahapan yang telah dilaksanakan. Progres otomatis tersinkron ke server &amp; akun Pengawas.
              </p>
            </div>

            <div className="flex items-center gap-3 bg-red-50/70 px-4 py-2.5 rounded-xl border border-red-100 self-start sm:self-center">
              <div className="text-right">
                <span className="block text-[10px] font-extrabold uppercase text-sdred-800">
                  Keterlaksanaan
                </span>
                <span className="text-sm sm:text-base font-extrabold text-emerald-700">
                  {pct}%
                </span>
              </div>
              <div className="w-24 bg-red-200/70 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>

          {!isPengawas && (
            <div className="flex justify-end mb-3">
              <button
                type="button"
                onClick={onAddManualChecklist}
                className="px-3 py-2 rounded-xl bg-sdred-700 hover:bg-sdred-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Tindak Lanjut Manual</span>
              </button>
            </div>
          )}

          <div className="space-y-3">
            {record.checklist.length === 0 ? (
              <p className="text-xs text-slate-500">
                Belum ada rekomendasi. Jalankan analisis AI atau tambahkan tindak lanjut manual.
              </p>
            ) : (
              record.checklist.map((item, idx) => {
                const d = drafts[item.id] || {
                  title: item.title,
                  description: item.description,
                  plannedDate: item.plannedDate || "",
                };
                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl border ${
                      item.isDone
                        ? "bg-emerald-50/70 border-emerald-200"
                        : "bg-slate-50/70 border-slate-200"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <input
                        type="checkbox"
                        disabled={isPengawas}
                        checked={item.isDone}
                        onChange={() => onToggleChecklist(item)}
                        className="w-5 h-5 accent-emerald-600 cursor-pointer disabled:cursor-not-allowed"
                      />
                      <span
                        className={`text-[10px] font-extrabold ${
                          item.isDone ? "text-emerald-700" : "text-amber-700"
                        }`}
                      >
                        {item.isDone ? "Terlaksana" : "Belum Dilaksanakan"}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Aksi {idx + 1} ({item.source.toUpperCase()})
                      </span>
                      {!isPengawas && (
                        <button
                          type="button"
                          onClick={() => onDeleteChecklistItem(item.id)}
                          className="ml-auto text-[11px] text-red-600 hover:text-red-800 font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>

                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Tindak lanjut / rekomendasi
                    </label>
                    <input
                      disabled={isPengawas}
                      value={d.title}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [item.id]: { ...d, title: e.target.value },
                        }))
                      }
                      className="w-full mb-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold disabled:bg-slate-100"
                    />
                    <textarea
                      rows={2}
                      disabled={isPengawas}
                      value={d.description}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [item.id]: { ...d, description: e.target.value },
                        }))
                      }
                      className="w-full mb-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs disabled:bg-slate-100"
                    />
                    <div className="flex flex-wrap items-end justify-between gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Waktu rencana pelaksanaan
                        </label>
                        <input
                          type="date"
                          disabled={isPengawas}
                          value={d.plannedDate}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [item.id]: { ...d, plannedDate: e.target.value },
                            }))
                          }
                          className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs disabled:bg-slate-100"
                        />
                      </div>
                      {!isPengawas && (
                        <button
                          type="button"
                          onClick={() => onSaveChecklistItem(item.id, d)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold cursor-pointer"
                        >
                          Simpan Perubahan Aksi
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Catatan Supervisi Pengawas / Lembaga */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-2">
              Catatan Supervisi Pengawas / Refleksi Lembaga
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <textarea
                rows={2}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Tuliskan catatan pendampingan pengawas atau progres pelaksanaan di sekolah..."
                className="flex-1 p-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sdred-600 outline-none"
              />
              <button
                type="button"
                disabled={isSavingNotes}
                onClick={() => onSaveNotes(notesDraft)}
                className="px-5 py-3 bg-sdred-800 hover:bg-sdred-900 disabled:opacity-60 text-white text-xs font-extrabold rounded-xl transition shrink-0 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSavingNotes ? "Menyimpan..." : "Simpan Catatan"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
