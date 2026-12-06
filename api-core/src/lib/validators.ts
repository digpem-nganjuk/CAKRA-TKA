import { z } from "zod";
import { ACADEMIC_YEARS, KECAMATAN_NGANJUK } from "../../../shared/masterData.ts";

/**
 * Sanitasi string dasar untuk mencegah injeksi HTML/XSS saat data disimpan ke database.
 */
export function sanitizeText(input: string): string {
  return input
    .replace(/<\s*script[^>]*>.*?<\s*\/\s*script\s*>/gis, "")
    .replace(/[<>]/g, "")
    .trim();
}

export const academicYearSchema = z.enum(
  ACADEMIC_YEARS as [string, ...string[]]
);

export const kecamatanSchema = z
  .string()
  .trim()
  .refine((v) => KECAMATAN_NGANJUK.includes(v), {
    message: "Kecamatan tidak valid untuk Kabupaten Nganjuk.",
  });

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username/NPSN/NIP minimal 3 karakter.")
  .max(40, "Username/NPSN/NIP maksimal 40 karakter.")
  .regex(/^[a-zA-Z0-9._-]+$/, "Username hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.");

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1, "Kata sandi wajib diisi.").max(128),
});

export const registerSchema = z.object({
  role: z.enum(["lembaga", "pengawas"]),
  username: usernameSchema,
  fullName: z.string().trim().min(3, "Nama minimal 3 karakter.").max(160).transform(sanitizeText),
  kecamatan: kecamatanSchema,
  password: z.string().min(6, "Kata sandi minimal 6 karakter demi keamanan.").max(128),
});

const scoreValueSchema = z.union([
  z.literal(""),
  z.number().min(0, "Skor minimal 0.").max(100, "Skor maksimal 100."),
]);

export const scoreMapSchema = z
  .record(z.string(), scoreValueSchema)
  .refine(
    (obj) =>
      Object.keys(obj).every((k) => {
        const n = Number(k);
        return Number.isInteger(n) && n >= 1 && n <= 30;
      }),
    { message: "Nomor indikator harus berada pada rentang 1 sampai 30." }
  );

export const upsertRecordSchema = z.object({
  academicYear: academicYearSchema,
  scoresBind: scoreMapSchema,
  scoresMtk: scoreMapSchema,
  kktpBind: z.number().min(0, "KKTP minimal 0.").max(100, "KKTP maksimal 100."),
  kktpMtk: z.number().min(0, "KKTP minimal 0.").max(100, "KKTP maksimal 100."),
});

export const updateNotesSchema = z.object({
  academicYear: academicYearSchema,
  notes: z.string().max(4000, "Catatan maksimal 4000 karakter.").transform(sanitizeText),
});

export const createChecklistSchema = z.object({
  academicYear: academicYearSchema,
  title: z.string().trim().min(2, "Judul aksi wajib diisi.").max(250).transform(sanitizeText),
  description: z.string().max(1500).default("").transform(sanitizeText),
  plannedDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.")
    .nullable()
    .optional(),
});

export const updateChecklistSchema = z.object({
  title: z.string().trim().min(2).max(250).transform(sanitizeText).optional(),
  description: z.string().max(1500).transform(sanitizeText).optional(),
  plannedDate: z
    .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal(""), z.null()])
    .optional(),
  isDone: z.boolean().optional(),
});

export const supervisorAssignmentSchema = z.object({
  kecamatan: kecamatanSchema,
  schoolNpsns: z.array(z.string().trim().min(3).max(20)).max(200),
});

export const analyzeRequestSchema = z.object({
  npsn: z.string().trim().min(3).max(20),
  academicYear: academicYearSchema,
  scoresBind: scoreMapSchema.optional(),
  scoresMtk: scoreMapSchema.optional(),
  kktpBind: z.number().min(0).max(100).optional(),
  kktpMtk: z.number().min(0).max(100).optional(),
});

export const adminResetPasswordSchema = z.object({
  newPassword: z.string().min(6, "Kata sandi baru minimal 6 karakter.").max(128),
});

export const adminStatusSchema = z.object({
  isActive: z.boolean(),
});
