import type { Context } from "hono";

export type UserRole = "lembaga" | "pengawas" | "admin";

export interface EnvConfig {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  INTERNAL_EMAIL_DOMAIN?: string;
  ALLOWED_ORIGINS?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
}

export interface ProfileRow {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
  kecamatan: string;
  assignment_kecamatan: string | null;
  is_active: boolean;
  created_at: string;
}

export interface AppVariables {
  env: EnvConfig;
  profile: ProfileRow;
  accessToken: string;
}

export type AppContext = Context<{ Variables: AppVariables }>;
