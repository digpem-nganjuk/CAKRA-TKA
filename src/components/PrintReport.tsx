import {
  BIND_STRUCTURE,
  MTK_STRUCTURE,
  calculateSubjectStats,
  getInterventionIndicators,
} from "../../shared/masterData";
import type { TkaRecord } from "../types";

interface PrintReportProps {
  record: TkaRecord;
}

export function PrintReport({ record }: PrintReportProps) {
  const bindStats = calculateSubjectStats(BIND_STRUCTURE, record.scoresBind);
  const mtkStats = calculateSubjectStats(MTK_STRUCTURE, record.scoresMtk);
  const activeAvgs = [bindStats.overallAvg, mtkStats.overallAvg].filter((v) => v > 0);
  const totalAvg =
    activeAvgs.length > 0
      ? activeAvgs.reduce((a, b) => a + b, 0) / activeAvgs.length
      : 0;

  const interventions = getInterventionIndicators(
    record.scoresBind,
    record.scoresMtk,
    record.kktpBind,
    record.kktpMtk
  );

  const elements = [
    ...bindStats.elements.map((e) => ({ label: `B. Indonesia — ${e.name}`, avg: e.avg })),
    ...mtkStats.elements.map((e) => ({ label: `Matematika — ${e.name}`, avg: e.avg })),
  ];

  const todayFormatted = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="print-only text-slate-900 text-xs leading-relaxed">
      {/* KOP SURAT RESMI */}
      <div className="border-b-4 border-double border-slate-900 pb-3 mb-4 flex items-center gap-4">
        <img
          src="https://iili.io/o9YF4hG.png"
          alt="Logo Dinas"
          className="h-16 w-16 object-contain shrink-0"
        />
        <div className="flex-1 text-center">
          <p className="text-xs font-bold uppercase tracking-wider">
            Pemerintah Kabupaten Nganjuk
          </p>
          <p className="text-sm font-extrabold uppercase tracking-wide">
            Dinas Pendidikan — Bidang Sekolah Dasar
          </p>
          <p className="text-base font-extrabold uppercase text-sdred-900 mt-0.5">
            Laporan Analisis Kompetensi &amp; Rekomendasi Aksi (CAKRA-TKA)
          </p>
          <p className="text-[11px] font-semibold text-slate-700 mt-0.5">
            Satuan Pendidikan: {record.schoolName} • NPSN: {record.npsn} • Kec. {record.kecamatan} • TA {record.academicYear}
          </p>
        </div>
      </div>

      {/* RINGKASAN SKOR */}
      <div className="grid grid-cols-4 gap-2 mb-4 print-break-inside-avoid">
        <div className="border border-slate-300 rounded-lg p-2.5 text-center">
          <div className="text-[10px] font-bold uppercase text-slate-500">Rata B. Indonesia</div>
          <div className="text-lg font-extrabold text-sdred-900">{bindStats.overallAvg.toFixed(2)}</div>
          <div className="text-[10px] text-slate-600">KKTP: {record.kktpBind}</div>
        </div>
        <div className="border border-slate-300 rounded-lg p-2.5 text-center">
          <div className="text-[10px] font-bold uppercase text-slate-500">Rata Matematika</div>
          <div className="text-lg font-extrabold text-amber-800">{mtkStats.overallAvg.toFixed(2)}</div>
          <div className="text-[10px] text-slate-600">KKTP: {record.kktpMtk}</div>
        </div>
        <div className="border border-slate-300 rounded-lg p-2.5 text-center">
          <div className="text-[10px] font-bold uppercase text-slate-500">Rata Gabungan</div>
          <div className="text-lg font-extrabold text-slate-900">{totalAvg.toFixed(2)}</div>
          <div className="text-[10px] text-slate-600">Skala 0–100</div>
        </div>
        <div className="border border-slate-300 rounded-lg p-2.5 text-center">
          <div className="text-[10px] font-bold uppercase text-slate-500">Tindak Lanjut</div>
          <div className="text-lg font-extrabold text-emerald-800">
            {record.checklist.filter((c) => c.isDone).length}/{record.checklist.length}
          </div>
          <div className="text-[10px] text-slate-600">Aksi Terlaksana</div>
        </div>
      </div>

      {/* PROFIL ELEMEN */}
      <div className="mb-4 border border-slate-300 rounded-lg p-3 print-break-inside-avoid">
        <h4 className="font-extrabold uppercase text-[11px] mb-2 border-b border-slate-200 pb-1">
          I. Profil Capaian per Elemen Kompetensi
        </h4>
        <div className="space-y-1.5">
          {elements.map((el) => (
            <div key={el.label} className="flex items-center gap-3">
              <div className="w-60 text-[11px] font-semibold truncate">{el.label}</div>
              <div className="flex-1 bg-slate-100 h-3 rounded overflow-hidden border border-slate-200">
                <div
                  className="bg-sdred-800 h-full"
                  style={{ width: `${Math.min(100, Math.max(0, el.avg))}%` }}
                />
              </div>
              <div className="w-12 text-right font-extrabold">{el.avg.toFixed(1)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* INDIKATOR DI BAWAH KKTP */}
      <div className="mb-4 print-break-inside-avoid">
        <h4 className="font-extrabold uppercase text-[11px] mb-1.5">
          II. Daftar Indikator di Bawah KKTP (Perlu Intervensi)
        </h4>
        <table className="w-full border-collapse border border-slate-300 text-[11px]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2 py-1 text-left w-28">Mapel</th>
              <th className="border border-slate-300 px-2 py-1 text-center w-14">No</th>
              <th className="border border-slate-300 px-2 py-1 text-left">Uraian Indikator</th>
              <th className="border border-slate-300 px-2 py-1 text-center w-16">Skor</th>
              <th className="border border-slate-300 px-2 py-1 text-center w-16">KKTP</th>
            </tr>
          </thead>
          <tbody>
            {interventions.bind.length === 0 && interventions.mtk.length === 0 ? (
              <tr>
                <td colSpan={5} className="border border-slate-300 px-2 py-2 text-center italic">
                  Tidak ada indikator di bawah KKTP.
                </td>
              </tr>
            ) : (
              [
                ...interventions.bind.map((x) => ({ ...x, kktp: record.kktpBind })),
                ...interventions.mtk.map((x) => ({ ...x, kktp: record.kktpMtk })),
              ].map((row) => (
                <tr key={`${row.subject}-${row.indNo}`}>
                  <td className="border border-slate-300 px-2 py-1">{row.subject}</td>
                  <td className="border border-slate-300 px-2 py-1 text-center font-bold">
                    #{row.indNo}
                  </td>
                  <td className="border border-slate-300 px-2 py-1">{row.name}</td>
                  <td className="border border-slate-300 px-2 py-1 text-center font-bold text-red-700">
                    {row.score.toFixed(1)}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-center">
                    {row.kktp.toFixed(1)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* DIAGNOSIS AI */}
      {record.aiDiagnosis && (
        <div className="mb-4 border border-slate-300 rounded-lg p-3 print-break-inside-avoid">
          <h4 className="font-extrabold uppercase text-[11px] mb-1">
            III. Diagnosis Akar Masalah Pembelajaran
          </h4>
          <p className="text-[11px] text-justify">{record.aiDiagnosis}</p>
        </div>
      )}

      {/* TABEL CEKLIS TINDAK LANJUT */}
      <div className="mb-4 print-break-inside-avoid">
        <h4 className="font-extrabold uppercase text-[11px] mb-1.5">
          IV. Rencana Aksi &amp; Ceklis Tindak Lanjut
        </h4>
        <table className="w-full border-collapse border border-slate-300 text-[11px]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2 py-1 text-center w-8">No</th>
              <th className="border border-slate-300 px-2 py-1 text-left">Tindak Lanjut &amp; Uraian</th>
              <th className="border border-slate-300 px-2 py-1 text-center w-24">Target Tanggal</th>
              <th className="border border-slate-300 px-2 py-1 text-center w-24">Status</th>
            </tr>
          </thead>
          <tbody>
            {record.checklist.length === 0 ? (
              <tr>
                <td colSpan={4} className="border border-slate-300 px-2 py-2 text-center italic">
                  Belum ada rencana tindak lanjut.
                </td>
              </tr>
            ) : (
              record.checklist.map((item, idx) => (
                <tr key={item.id}>
                  <td className="border border-slate-300 px-2 py-1 text-center">{idx + 1}</td>
                  <td className="border border-slate-300 px-2 py-1">
                    <div className="font-bold">{item.title}</div>
                    {item.description && <div className="text-slate-600">{item.description}</div>}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-center">
                    {item.plannedDate || "-"}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-center font-bold">
                    {item.isDone ? "Terlaksana" : "Belum"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* CATATAN SUPERVISI */}
      <div className="mb-6 border border-slate-300 rounded-lg p-3 print-break-inside-avoid">
        <h4 className="font-extrabold uppercase text-[11px] mb-1">
          V. Catatan Supervisi Pengawas SD / Refleksi Lembaga
        </h4>
        <p className="text-[11px] min-h-[32px]">
          {record.supervisorNotes || "Tidak ada catatan supervisi tambahan."}
        </p>
      </div>

      {/* TANDA TANGAN RESMI */}
      <div className="grid grid-cols-2 gap-8 pt-2 print-break-inside-avoid text-[11px]">
        <div className="text-center">
          <p>Mengetahui,</p>
          <p className="font-bold">Pengawas Sekolah Dasar</p>
          <div className="h-16" />
          <p className="font-bold underline">( ...................................................... )</p>
          <p>NIP. ...........................................</p>
        </div>
        <div className="text-center">
          <p>Nganjuk, {todayFormatted}</p>
          <p className="font-bold">Kepala {record.schoolName}</p>
          <div className="h-16" />
          <p className="font-bold underline">( ...................................................... )</p>
          <p>NIP. ...........................................</p>
        </div>
      </div>
    </div>
  );
}
