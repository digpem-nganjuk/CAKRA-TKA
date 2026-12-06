import type { AcademicYear, ScoreMap } from "../shared/masterData";

export type UserRole = "lembaga" | "pengawas" | "admin";

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  kecamatan: string;
  assignmentKecamatan?: string | null;
}

export interface ChecklistItem {
  id: string;
  title: string;
  description: string;
  plannedDate: string;
  isDone: boolean;
  source: "ai" | "manual";
  sortOrder: number;
  updatedAt?: string;
}

export interface TkaRecord {
  id: string | null;
  npsn: string;
  schoolName: string;
  kecamatan: string;
  academicYear: AcademicYear;
  scoresBind: ScoreMap;
  scoresMtk: ScoreMap;
  kktpBind: number;
  kktpMtk: number;
  aiDiagnosis: string | null;
  aiGeneratedAt: string | null;
  aiProvider: string | null;
  supervisorNotes: string;
  checklist: ChecklistItem[];
  updatedAt: string | null;
}

export interface SchoolOption {
  npsn: string;
  schoolName: string;
  kecamatan: string;
}

export interface RekapSchoolRow {
  npsn: string;
  schoolName: string;
  kecamatan: string;
  avgBind: number;
  avgMtk: number;
  lowestIndicator: {
    subject: string;
    indNo: number;
    score: number;
  } | null;
  checklistDone: number;
  checklistTotal: number;
  checklistPct: number;
  updatedAt: string | null;
}

export interface AdminUserRow {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  kecamatan: string;
  isActive: boolean;
  createdAt: string;
}

export interface AuditLogRow {
  id: number;
  actorUsername: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetNpsn: string;
  details: Record<string, unknown>;
  ipAddress: string;
  createdAt: string;
}

export type SaveSyncStatus = "idle" | "dirty" | "saving" | "saved" | "error" | "demo";
