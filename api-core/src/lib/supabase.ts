import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { EnvConfig } from "../types.ts";

export function getSupabaseAdmin(env: EnvConfig): SupabaseClient {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Konfigurasi SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diatur.");
  }
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function getSupabaseAnon(env: EnvConfig): SupabaseClient {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    throw new Error("Konfigurasi SUPABASE_URL atau SUPABASE_ANON_KEY belum diatur.");
  }
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function getSupabaseUserClient(env: EnvConfig, accessToken: string): SupabaseClient {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    throw new Error("Konfigurasi SUPABASE_URL atau SUPABASE_ANON_KEY belum diatur.");
  }
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
}

export function usernameToInternalEmail(username: string, env: EnvConfig): string {
  const domain = (env.INTERNAL_EMAIL_DOMAIN || "cakra-tka.nganjuk.id").trim().toLowerCase();
  const safeUser = normalizeUsername(username);
  return `${safeUser}@${domain}`;
}
