import * as XLSX from "xlsx";
import {
  BIND_STRUCTURE,
  MTK_STRUCTURE,
  type AcademicYear,
  type ScoreMap,
} from "../../shared/masterData";

export function downloadExcelTemplate(
  subject: "bind" | "mtk",
  academicYear: AcademicYear
): void {
  const structure = subject === "bind" ? BIND_STRUCTURE : MTK_STRUCTURE;
  const rows: (string | number)[][] = [["No Indikator", "Indikator", "Nilai (0-100)"]];
  structure
    .filter((r) => r.level === "Indikator" && r.indNo !== undefined)
    .forEach((r) => rows.push([r.indNo!, r.name, ""]));

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [{ wch: 16 }, { wch: 100 }, { wch: 18 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    ws,
    subject === "bind" ? "Bahasa Indonesia" : "Matematika"
  );
  XLSX.writeFile(
    wb,
    `Template_Nilai_${subject === "bind" ? "Bahasa_Indonesia" : "Matematika"}_${academicYear.replace("/", "-")}.xlsx`
  );
}

export function exportScoresExcel(
  subject: "bind" | "mtk",
  npsn: string,
  academicYear: AcademicYear,
  scores: ScoreMap
): void {
  const structure = subject === "bind" ? BIND_STRUCTURE : MTK_STRUCTURE;
  const rows: (string | number)[][] = [["No Indikator", "Indikator", "Nilai (0-100)"]];
  structure
    .filter((r) => r.level === "Indikator" && r.indNo !== undefined)
    .forEach((r) => rows.push([r.indNo!, r.name, scores[String(r.indNo!)] ?? ""]));

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [{ wch: 16 }, { wch: 100 }, { wch: 18 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Nilai");
  XLSX.writeFile(
    wb,
    `Nilai_${subject}_${npsn}_${academicYear.replace("/", "-")}.xlsx`
  );
}

export async function parseImportedScoresExcel(
  file: File
): Promise<{ scores: ScoreMap; count: number }> {
  const data = await file.arrayBuffer();
  const wb = XLSX.read(data, { type: "array" });
  const rows = XLSX.utils.sheet_to_json<(string | number)[]>(
    wb.Sheets[wb.SheetNames[0]],
    { header: 1, defval: "" }
  );

  const parsed: ScoreMap = {};
  let count = 0;

  for (const row of rows.slice(1)) {
    const no = Number(row[0]);
    const rawVal = row[2];
    if (
      Number.isInteger(no) &&
      no >= 1 &&
      no <= 30 &&
      rawVal !== "" &&
      Number.isFinite(Number(rawVal)) &&
      Number(rawVal) >= 0 &&
      Number(rawVal) <= 100
    ) {
      parsed[String(no)] = Number(rawVal);
      count++;
    }
  }

  if (count === 0) {
    throw new Error(
      "Tidak ditemukan nilai valid. Gunakan kolom A = No Indikator (1-30) dan kolom C = Nilai (0-100)."
    );
  }

  return { scores: parsed, count };
}

export interface KabupatenExportRow {
  npsn: string;
  schoolName: string;
  kecamatan: string;
  academicYear: string;
  avgBind: number;
  avgMtk: number;
  kktpBind: number;
  kktpMtk: number;
  lowestIndicator: string;
  checklistDone: number;
  checklistTotal: number;
  checklistPct: number;
  supervisorNotes: string;
  updatedAt: string;
}

export function exportKabupatenRekapExcel(
  academicYear: string,
  rows: KabupatenExportRow[]
): void {
  const sheetRows: (string | number)[][] = [
    [
      "NPSN",
      "Nama Satuan Pendidikan",
      "Kecamatan",
      "Tahun Ajaran",
      "Rata-Rata B. Indonesia",
      "Rata-Rata Matematika",
      "KKTP B. Indonesia",
      "KKTP Matematika",
      "Indikator Terendah",
      "Aksi Terlaksana",
      "Total Aksi",
      "Progres (%)",
      "Catatan Supervisi",
      "Terakhir Diperbarui",
    ],
    ...rows.map((r) => [
      r.npsn,
      r.schoolName,
      r.kecamatan,
      r.academicYear,
      r.avgBind,
      r.avgMtk,
      r.kktpBind,
      r.kktpMtk,
      r.lowestIndicator,
      r.checklistDone,
      r.checklistTotal,
      r.checklistPct,
      r.supervisorNotes,
      r.updatedAt ? new Date(r.updatedAt).toLocaleString("id-ID") : "-",
    ]),
  ];

  const ws = XLSX.utils.aoa_to_sheet(sheetRows);
  ws["!cols"] = [
    { wch: 14 },
    { wch: 36 },
    { wch: 18 },
    { wch: 14 },
    { wch: 18 },
    { wch: 18 },
    { wch: 14 },
    { wch: 14 },
    { wch: 34 },
    { wch: 14 },
    { wch: 12 },
    { wch: 12 },
    { wch: 42 },
    { wch: 22 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Rekap Kab Nganjuk");
  XLSX.writeFile(
    wb,
    `Rekap_CAKRA_TKA_Kab_Nganjuk_${academicYear.replace("/", "-")}.xlsx`
  );
}
