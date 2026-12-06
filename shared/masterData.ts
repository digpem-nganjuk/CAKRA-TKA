export type AcademicYear = "2025/2026" | "2026/2027" | "2027/2028" | "2028/2029";

export const ACADEMIC_YEARS: AcademicYear[] = [
  "2025/2026",
  "2026/2027",
  "2027/2028",
  "2028/2029",
];

// 20 Kecamatan Kabupaten Nganjuk (urut abjad - sama persis dengan prototipe)
export const KECAMATAN_NGANJUK: readonly string[] = [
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

export type StructureLevel = "Elemen" | "Subelemen" | "Kompetensi" | "Indikator";

export interface IndicatorRow {
  no: number;
  level: StructureLevel;
  indNo?: number;
  name: string;
}

// 30 Indikator Bahasa Indonesia (3 Elemen)
export const BIND_STRUCTURE: readonly IndicatorRow[] = [
  { no: 1, level: "Elemen", name: "Pemahaman Tekstual" },
  { no: 2, level: "Subelemen", name: "Menyusun kembali informasi dari teks dalam bentuk ikhtisar/bagan." },
  { no: 3, level: "Indikator", indNo: 1, name: "Menentukan bagan kerangka isi/informasi dalam teks. (1)" },
  { no: 4, level: "Subelemen", name: "Mengidentifikasi informasi tersurat dalam teks." },
  { no: 5, level: "Indikator", indNo: 9, name: "Menentukan informasi tersurat pada teks. (9)" },
  { no: 6, level: "Indikator", indNo: 11, name: "Menentukan informasi tersurat pada teks. (11)" },
  { no: 7, level: "Indikator", indNo: 12, name: "Menentukan informasi tersurat dalam teks. (12)" },
  { no: 8, level: "Indikator", indNo: 13, name: "Menentukan informasi tersurat pada teks. (13)" },
  { no: 9, level: "Indikator", indNo: 19, name: "Menentukan informasi tersurat pada teks. (19)" },
  { no: 10, level: "Indikator", indNo: 28, name: "Menentukan informasi tersurat dalam teks. (28)" },
  { no: 11, level: "Subelemen", name: "Mengidentifikasi objek berdasarkan kosakata yang digunakan dalam teks fiksi atau nonfiksi." },
  { no: 12, level: "Indikator", indNo: 25, name: "Menentukan kosakata yang sesuai dengan objek dalam teks. (25)" },
  { no: 13, level: "Elemen", name: "Pemahaman Inferensial" },
  { no: 14, level: "Subelemen", name: "Menjelaskan makna ungkapan yang digunakan dalam teks." },
  { no: 15, level: "Indikator", indNo: 2, name: "Menentukan makna ungkapan dalam teks. (2)" },
  { no: 16, level: "Indikator", indNo: 7, name: "Menjelaskan makna ungkapan atau idiom dalam teks. (7)" },
  { no: 17, level: "Indikator", indNo: 22, name: "Menentukan makna ungkapan/peribahasa sederhana dalam teks. (22)" },
  { no: 18, level: "Subelemen", name: "Menyimpulkan ide pokok, gagasan pendukung, amanat, tokoh, peristiwa, dan/atau nilai-nilai dalam teks." },
  { no: 19, level: "Indikator", indNo: 4, name: "Menyusun kesimpulan untuk menentukan relevansi isi dalam teks. (4)" },
  { no: 20, level: "Indikator", indNo: 6, name: "Menyimpulkan nilai-nilai yang terdapat dalam teks. (6)" },
  { no: 21, level: "Indikator", indNo: 10, name: "Menyusun inferensi atau kesimpulan isi dalam teks. (10)" },
  { no: 22, level: "Indikator", indNo: 14, name: "Menyusun kesimpulan berdasarkan unsur intrinsik dalam teks. (14)" },
  { no: 23, level: "Indikator", indNo: 16, name: "Menjelaskan ide pokok atau fokus utama teks. (16)" },
  { no: 24, level: "Indikator", indNo: 17, name: "Menyimpulkan isi atau substansi dalam teks. (17)" },
  { no: 25, level: "Indikator", indNo: 20, name: "Menyimpulkan perasaan dan sifat tokoh dalam teks. (20)" },
  { no: 26, level: "Indikator", indNo: 29, name: "Menyimpulkan sifat atau karakter tokoh dalam teks. (29)" },
  { no: 27, level: "Subelemen", name: "Menyimpulkan perubahan sederhana pada objek, karakter, dan/atau latar dalam teks fiksi atau nonfiksi." },
  { no: 28, level: "Indikator", indNo: 5, name: "Menyimpulkan perbedaan informasi dalam teks. (5)" },
  { no: 29, level: "Indikator", indNo: 23, name: "Menyimpulkan perubahan karakter atau watak tokoh dalam teks. (23)" },
  { no: 30, level: "Indikator", indNo: 26, name: "Menyimpulkan perubahan karakter tokoh dalam teks. (26)" },
  { no: 31, level: "Elemen", name: "Evaluasi dan Apresiasi" },
  { no: 32, level: "Subelemen", name: "Menilai kesesuaian antarunsur dan/atau antarinformasi dalam teks." },
  { no: 33, level: "Indikator", indNo: 3, name: "Menentukan kesesuaian antara judul dengan isi teks. (3)" },
  { no: 34, level: "Indikator", indNo: 18, name: "Menilai kesesuaian antara ilustrasi dengan isi teks. (18)" },
  { no: 35, level: "Subelemen", name: "Menilai relevansi peristiwa dalam teks dengan kehidupan sehari-hari berdasarkan pengalaman atau pengetahuan pribadi." },
  { no: 36, level: "Indikator", indNo: 8, name: "Merefleksi peristiwa/kejadian dalam teks dengan kehidupan sehari-hari. (8)" },
  { no: 37, level: "Indikator", indNo: 15, name: "Merefleksikan pengetahuan baru dari teks dalam kehidupan sehari-hari. (15)" },
  { no: 38, level: "Indikator", indNo: 21, name: "Merefleksikan pengetahuan baru dari teks dengan kehidupan sehari-hari. (21)" },
  { no: 39, level: "Indikator", indNo: 24, name: "Merefleksikan nilai-nilai keteladanan dalam teks. (24)" },
  { no: 40, level: "Subelemen", name: "Menyimpulkan respons emosional terhadap unsur teks fiksi." },
  { no: 41, level: "Indikator", indNo: 27, name: "Menentukan respons emosional terhadap peristiwa/konflik yang dialami tokoh dalam teks. (27)" },
  { no: 42, level: "Indikator", indNo: 30, name: "Menentukan respons emosional dari peristiwa/konflik dalam teks. (30)" },
];

// 30 Indikator Matematika (3 Elemen)
export const MTK_STRUCTURE: readonly IndicatorRow[] = [
  { no: 1, level: "Elemen", name: "Bilangan" },
  { no: 2, level: "Subelemen", name: "Bilangan Rasional" },
  { no: 3, level: "Kompetensi", name: "Kemampuan memahami, mengaplikasikan, dan bernalar yang lebih tinggi untuk menyelesaikan permasalahan terkait pecahan senilai menggunakan gambar dan simbol matematika" },
  { no: 4, level: "Indikator", indNo: 1, name: "Menentukan representasi pecahan dari bagian suatu objek utuh. (1)" },
  { no: 5, level: "Kompetensi", name: "Mengurutkan beberapa bilangan yang dinyatakan dalam bentuk berbeda (bilangan cacah, pecahan, desimal, dan persentase)" },
  { no: 6, level: "Indikator", indNo: 2, name: "Mengurutkan beberapa bilangan yang dinyatakan dalam bentuk berbeda (2)" },
  { no: 7, level: "Kompetensi", name: "Menentukan faktor suatu bilangan cacah dan mengenal bilangan prima" },
  { no: 8, level: "Indikator", indNo: 3, name: "Membandingkan dan mengurutkan berbagai jenis bilangan yang meliputi pecahan, bilangan cacah, desimal, serta persentase. (3)" },
  { no: 9, level: "Kompetensi", name: "Menggunakan penjumlahan/ pengurangan/perkalian/ pembagian dua bilangan cacah (bilangan dan hasil operasi maks. empat angka). (termasuk mengestimasi hasil operasi)" },
  { no: 10, level: "Indikator", indNo: 4, name: "Menggunakan operasi bilangan cacah (maks. empat angka) dan menyatakannya dalam berbagai bentuk. (4)" },
  { no: 11, level: "Kompetensi", name: "Kemampuan memahami, mengaplikasikan, dan bernalar yang lebih tinggi untuk menyelesaikan permasalahan terkait operasi penjumlahan, pengurangan, perkalian, dan pembagian bilangan cacah" },
  { no: 12, level: "Indikator", indNo: 5, name: "Memodelkan masalah kontekstual ke dalam bentuk kalimat matematika yang melibatkan bilangan cacah. (5)" },
  { no: 13, level: "Indikator", indNo: 7, name: "Mengevaluasi kebenaran hasil operasi aritmetika bilangan cacah pada diagram alir. (7)" },
  { no: 14, level: "Kompetensi", name: "Kemampuan memahami, mengaplikasikan, dan bernalar yang lebih tinggi untuk menyelesaikan permasalahan terkait operasi penjumlahan dan pengurangan bilangan pecahan, serta operasi perkalian dan pembagian bilangan pecahan dengan bilangan asli" },
  { no: 15, level: "Indikator", indNo: 6, name: "Menentukan hasil operasi hitung campuran yang melibatkan pecahan dan bilangan asli. (6)" },
  { no: 16, level: "Kompetensi", name: "Menyelesaikan persamaan sederhana menggunakan operasi penjumlahan atau pengurangan (dalam bentuk sederhana)" },
  { no: 17, level: "Indikator", indNo: 8, name: "Menyelesaikan persamaan sederhana menggunakan operasi penjumlahan atau pengurangan dalam bentuk sederhana (8)" },
  { no: 18, level: "Indikator", indNo: 9, name: "Menyelesaikan persamaan sederhana menggunakan operasi penjumlahan atau pengurangan dalam bentuk sederhana. (9)" },
  { no: 19, level: "Kompetensi", name: "Menyelesaikan persamaan sederhana menggunakan operasi penjumlahan, pengurangan, perkalian, dan pembagian (dalam bentuk sederhana)" },
  { no: 20, level: "Indikator", indNo: 10, name: "Menyelesaikan persamaan sederhana menggunakan berbagai bentuk operasi bilangan (dalam bentuk sederhana) (10)" },
  { no: 21, level: "Indikator", indNo: 11, name: "Mengevaluasi informasi dengan menggunakan persamaan sederhana dengan operasi penjumlahan, pengurangan, perkalian, dan pembagian (11)" },
  { no: 22, level: "Kompetensi", name: "Menentukan KPK dan FPB" },
  { no: 23, level: "Indikator", indNo: 12, name: "Menentukan KPK dan FPB dari informasi (12)" },
  { no: 24, level: "Elemen", name: "Geometri dan Pengukuran" },
  { no: 25, level: "Subelemen", name: "Objek Geometri" },
  { no: 26, level: "Kompetensi", name: "Kemampuan memahami, mengaplikasikan, dan bernalar yang lebih tinggi untuk menyelesaikan permasalahan terkait bentuk bangun datar" },
  { no: 27, level: "Indikator", indNo: 13, name: "Membedakan ciri-ciri berbagai jenis bangun datar. (13)" },
  { no: 28, level: "Indikator", indNo: 14, name: "Mengidentifikasi berbagai bangun datar penyusun suatu bangun segi banyak. (14)" },
  { no: 29, level: "Kompetensi", name: "Kemampuan memahami, mengaplikasikan, dan bernalar yang lebih tinggi untuk menyelesaikan permasalahan terkait konstruksi bangun ruang dan visualisasi spasial (bagian depan, atas, dan samping)." },
  { no: 30, level: "Indikator", indNo: 15, name: "Menyelesaikan masalah terkait konstruksi bangun ruang dan visualisasi spasial. (15)" },
  { no: 31, level: "Kompetensi", name: "Mengidentifikasi ciri-ciri dari segiempat, segitiga, segibanyak, dan lingkaran." },
  { no: 32, level: "Indikator", indNo: 23, name: "Mengidentifikasi bentuk gambar benda berdasarkan ciri-ciri dari segiempat, segitiga, segibanyak, dan lingkaran (23)" },
  { no: 33, level: "Subelemen", name: "Pengukuran" },
  { no: 34, level: "Kompetensi", name: "Kemampuan memahami, mengaplikasikan, dan bernalar yang lebih tinggi untuk menyelesaikan permasalahan terkait panjang benda menggunakan satuan baku" },
  { no: 35, level: "Indikator", indNo: 16, name: "Mengidentifikasi kelogisan penggunaan satuan baku panjang dalam masalah pengukuran. (16)" },
  { no: 36, level: "Kompetensi", name: "Kemampuan memahami, mengaplikasikan, dan bernalar yang lebih tinggi untuk menyelesaikan permasalahan terkait volume benda menggunakan satuan baku" },
  { no: 37, level: "Indikator", indNo: 17, name: "Menentukan representasi visual dari volume benda menggunakan satuan baku. (17)" },
  { no: 38, level: "Kompetensi", name: "Kemampuan memahami, mengaplikasikan, dan bernalar yang lebih tinggi untuk menyelesaikan permasalahan terkait berat benda menggunakan satuan baku" },
  { no: 39, level: "Indikator", indNo: 18, name: "Menentukan representasi kesetimbangan neraca berdasarkan perbandingan berat benda. (18)" },
  { no: 40, level: "Kompetensi", name: "Kemampuan memahami, mengaplikasikan, dan bernalar yang lebih tinggi untuk menyelesaikan permasalahan terkait waktu" },
  { no: 41, level: "Indikator", indNo: 19, name: "Menentukan durasi suatu aktivitas berdasarkan keterangan waktu pada jam analog. (19)" },
  { no: 42, level: "Kompetensi", name: "Kemampuan memahami, mengaplikasikan, dan bernalar yang lebih tinggi untuk menyelesaikan permasalahan terkait keliling dan luas bangun datar (segitiga, segiempat, dan segi banyak)" },
  { no: 43, level: "Indikator", indNo: 20, name: "Menghitung keliling bangun datar segi banyak tidak beraturan yang diketahui panjang semua sisinya. (20)" },
  { no: 44, level: "Indikator", indNo: 21, name: "Menentukan luas bangun datar segi banyak yang terbentuk dari gabungan beberapa segitiga. (21)" },
  { no: 45, level: "Kompetensi", name: "Menghitung keliling dan luas persegi panjang bila diketahui panjang dan lebarnya, dan menghitung panjang atau lebar bila diketahui luas/keliling dan salah satu sisinya." },
  { no: 46, level: "Indikator", indNo: 22, name: "Menggunakan konsep keliling atau luas persegi/persegi panjang dalam menyelesaikan permasalahan (22)" },
  { no: 47, level: "Kompetensi", name: "Menentukan panjang dan berat benda menggunakan satuan baku (termasuk menentukan satuan yang tepat)" },
  { no: 48, level: "Indikator", indNo: 24, name: "Menganalisis/mengevaluasi pernyataan berdasarkan konsep pengukuran panjang dan berat benda menggunakan satuan baku. (24)" },
  { no: 49, level: "Kompetensi", name: "Kemampuan memahami, mengaplikasikan, dan bernalar yang lebih tinggi untuk menyelesaikan permasalahan terkait besar sudut" },
  { no: 50, level: "Indikator", indNo: 25, name: "Menentukan besar sudut yang terbentuk dari ilustrasi masalah kontekstual berdasarkan jenis sudutnya. (25)" },
  { no: 51, level: "Elemen", name: "Data dan Ketidakpastian" },
  { no: 52, level: "Subelemen", name: "Penyajian dan Penggunaan Data" },
  { no: 53, level: "Kompetensi", name: "Kemampuan memahami, mengaplikasikan, dan bernalar yang lebih tinggi untuk menyelesaikan permasalahan terkait pengambilan informasi dan penggunaan data" },
  { no: 54, level: "Indikator", indNo: 26, name: "Mengidentifikasi kesalahan penyajian data dalam bentuk diagram batang. (26)" },
  { no: 55, level: "Kompetensi", name: "Menyajikan, menganalisis, dan menginterpretasi data dalam bentuk diagram batang atau tabel." },
  { no: 56, level: "Indikator", indNo: 27, name: "Menginterpretasi informasi diagram atau tabel untuk menyelesaikan permasalahan yang disajikan. (27)" },
  { no: 57, level: "Indikator", indNo: 28, name: "Menginterpretasi data berdasarkan kategori tertentu. (28)" },
  { no: 58, level: "Indikator", indNo: 29, name: "Menyelesaikan permasalahan berkaitan dengan penyajian data dalam bentuk diagram batang atau tabel (29)" },
  { no: 59, level: "Indikator", indNo: 30, name: "Menginterpretasi data diagram batang atau tabel untuk menyelesaikan permasalahan. (30)" },
];

export type ScoreMap = Record<string, number | "">;

export interface ElementStat {
  name: string;
  scores: number[];
  avg: number;
}

export interface SubjectStats {
  overallAvg: number;
  elements: ElementStat[];
  filledCount: number;
}

export interface IndicatorScoreItem {
  subject: "Bahasa Indonesia" | "Matematika";
  indNo: number;
  name: string;
  score: number;
}

export function getPredikat(
  score: number | "" | null | undefined,
  kktp = 70
): { label: string; badgeClass: string; isBelowKktp: boolean } {
  if (score === null || score === undefined || score === "" || Number.isNaN(Number(score))) {
    return {
      label: "Belum Diisi",
      badgeClass: "bg-slate-100 text-slate-500",
      isBelowKktp: false,
    };
  }
  const num = Number(score);
  if (num < Number(kktp)) {
    return {
      label: "Perlu Intervensi",
      badgeClass: "bg-red-100 text-sdred-800",
      isBelowKktp: true,
    };
  }
  return {
    label: "Tercapai",
    badgeClass: "bg-emerald-100 text-emerald-800",
    isBelowKktp: false,
  };
}

export function calculateSubjectStats(
  structure: readonly IndicatorRow[],
  scoresObj: ScoreMap | Record<string, unknown> = {}
): SubjectStats {
  const elements: ElementStat[] = [];
  let currentEl: ElementStat | null = null;
  const allScores: number[] = [];

  for (const item of structure) {
    if (item.level === "Elemen") {
      currentEl = { name: item.name, scores: [], avg: 0 };
      elements.push(currentEl);
    } else if (item.level === "Indikator" && item.indNo !== undefined) {
      const raw = scoresObj[String(item.indNo)];
      const val = raw === "" || raw === null || raw === undefined ? NaN : Number(raw);
      if (Number.isFinite(val) && val >= 0 && val <= 100) {
        allScores.push(val);
        if (currentEl) currentEl.scores.push(val);
      }
    }
  }

  const overallAvg =
    allScores.length > 0
      ? allScores.reduce((a, b) => a + b, 0) / allScores.length
      : 0;

  for (const el of elements) {
    el.avg =
      el.scores.length > 0
        ? el.scores.reduce((a, b) => a + b, 0) / el.scores.length
        : 0;
  }

  return { overallAvg, elements, filledCount: allScores.length };
}

export function getLowestIndicators(
  scoresBind: ScoreMap | Record<string, unknown>,
  scoresMtk: ScoreMap | Record<string, unknown>,
  limit = 5
): IndicatorScoreItem[] {
  const combined: IndicatorScoreItem[] = [];

  for (const r of BIND_STRUCTURE) {
    if (r.level !== "Indikator" || r.indNo === undefined) continue;
    const raw = scoresBind?.[String(r.indNo)];
    const v = raw === "" || raw === null || raw === undefined ? NaN : Number(raw);
    if (Number.isFinite(v) && v >= 0 && v <= 100) {
      combined.push({
        subject: "Bahasa Indonesia",
        indNo: r.indNo,
        name: r.name,
        score: v,
      });
    }
  }

  for (const r of MTK_STRUCTURE) {
    if (r.level !== "Indikator" || r.indNo === undefined) continue;
    const raw = scoresMtk?.[String(r.indNo)];
    const v = raw === "" || raw === null || raw === undefined ? NaN : Number(raw);
    if (Number.isFinite(v) && v >= 0 && v <= 100) {
      combined.push({
        subject: "Matematika",
        indNo: r.indNo,
        name: r.name,
        score: v,
      });
    }
  }

  return combined.sort((a, b) => a.score - b.score).slice(0, limit);
}

export function getInterventionIndicators(
  scoresBind: ScoreMap | Record<string, unknown>,
  scoresMtk: ScoreMap | Record<string, unknown>,
  kktpBind = 70,
  kktpMtk = 70
): { bind: IndicatorScoreItem[]; mtk: IndicatorScoreItem[] } {
  const collect = (
    structure: readonly IndicatorRow[],
    scores: ScoreMap | Record<string, unknown>,
    subject: "Bahasa Indonesia" | "Matematika",
    threshold: number
  ): IndicatorScoreItem[] => {
    const out: IndicatorScoreItem[] = [];
    for (const r of structure) {
      if (r.level !== "Indikator" || r.indNo === undefined) continue;
      const raw = scores?.[String(r.indNo)];
      const score = raw === "" || raw === null || raw === undefined ? NaN : Number(raw);
      if (Number.isFinite(score) && score >= 0 && score < Number(threshold)) {
        out.push({ subject, indNo: r.indNo, name: r.name, score });
      }
    }
    return out;
  };

  return {
    bind: collect(BIND_STRUCTURE, scoresBind || {}, "Bahasa Indonesia", kktpBind),
    mtk: collect(MTK_STRUCTURE, scoresMtk || {}, "Matematika", kktpMtk),
  };
}

export interface GeneratedActionItem {
  title: string;
  description: string;
}

export interface LocalAiAnalysisResult {
  diagnosis: string;
  recommendations: GeneratedActionItem[];
  provider: "local-rule-engine";
}

export function buildLocalAiAnalysis(params: {
  schoolName: string;
  scoresBind: ScoreMap;
  scoresMtk: ScoreMap;
  kktpBind: number;
  kktpMtk: number;
}): LocalAiAnalysisResult {
  const interventions = getInterventionIndicators(
    params.scoresBind,
    params.scoresMtk,
    params.kktpBind,
    params.kktpMtk
  );
  const lowest = getLowestIndicators(params.scoresBind, params.scoresMtk, 4);
  const topLowest = lowest[0];
  const secondLowest = lowest[1] || lowest[0];

  if (!topLowest) {
    return {
      diagnosis: `Belum terdapat skor indikator yang terisi pada ${params.schoolName}. Silakan lengkapi nilai Bahasa Indonesia maupun Matematika terlebih dahulu untuk memperoleh diagnosis pedagogis.`,
      recommendations: [],
      provider: "local-rule-engine",
    };
  }

  const diagnosis = `Berdasarkan pemindaian 60 indikator TKA pada ${params.schoolName}, ditemukan ${interventions.bind.length} indikator Bahasa Indonesia (KKTP ${params.kktpBind}) dan ${interventions.mtk.length} indikator Matematika (KKTP ${params.kktpMtk}) di bawah KKTP. Titik terendah pada mata pelajaran ${topLowest.subject} indikator nomor (${topLowest.indNo}) "${topLowest.name}" dengan capaian rata-rata ${topLowest.score.toFixed(1)}, diikuti oleh ${secondLowest.subject} indikator nomor (${secondLowest.indNo}) "${secondLowest.name}" (skor ${secondLowest.score.toFixed(1)}). Hal ini mengindikasikan peserta didik masih memerlukan penguatan pada penalaran kontekstual, pembiasaan soal berbasis stimulus literasi-numerasi bertingkat (HOTS), serta pendampingan latihan terstruktur sebelum pelaksanaan TKA tahun berikutnya.`;

  const recommendations: GeneratedActionItem[] = [
    {
      title: `Bedah SKL & Modul Ajar Khusus Indikator (${topLowest.indNo}) ${topLowest.subject}`,
      description: `KKG tingkat sekolah menyusun perangkat ajar dan LKPD kontekstual untuk mengatasi kesulitan pada: "${topLowest.name}".`,
    },
    {
      title: "Program Pembiasaan 15 Menit Literasi & Numerasi Pagi",
      description:
        "Melatih siswa kelas tinggi membedah teks informasi/fiksi dan soal cerita multi-langkah setiap awal pembelajaran.",
    },
    {
      title: `Klinik Belajar & Scaffolding Indikator (${secondLowest.indNo}) ${secondLowest.subject}`,
      description: `Mengelompokkan siswa dengan capaian di bawah KKTP untuk pendampingan intensif pada kompetensi: "${secondLowest.name}".`,
    },
    {
      title: "Penyusunan Bank Soal Latihan TKA Setara AKM/HOTS",
      description:
        "Guru kelas IV–VI menyusun instrumen asesmen formatif mingguan yang mengacu langsung pada 4 indikator terendah hasil analisis.",
    },
    {
      title: "Try Out Berkala & Analisis Butir Soal Mandiri",
      description:
        "Melaksanakan simulasi TKA minimal 2 kali per semester dan mengevaluasi kenaikan skor per indikator.",
    },
    {
      title: "Pelaporan & Pendampingan Supervisi Akademik bersama Pengawas SD",
      description:
        "Kepala Sekolah dan guru memaparkan bukti fisik keterlaksanaan rencana aksi kepada Pengawas Sekolah pembina.",
    },
  ];

  return {
    diagnosis,
    recommendations,
    provider: "local-rule-engine",
  };
}
