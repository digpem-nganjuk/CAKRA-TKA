/**
 * CAKRA-TKA — Seeder Akun Administrator Awal
 * Menjalankan pembuatan akun admin secara idempoten ke Supabase Auth & tabel profiles.
 * Password TIDAK pernah di-hardcode di sini; wajib diatur melalui ADMIN_INITIAL_PASSWORD di .env.
 */
import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const INTERNAL_EMAIL_DOMAIN = (
  process.env.INTERNAL_EMAIL_DOMAIN || "cakra-tka.nganjuk.id"
).trim();
const ADMIN_INITIAL_PASSWORD = process.env.ADMIN_INITIAL_PASSWORD;

const INITIAL_ADMINS = [
  {
    username: "197203041999111001",
    fullName: "BACHRUL MUJIB, S.Pd., M.Pd.",
    kecamatan: "Nganjuk",
  },
  {
    username: "198505232009011008",
    fullName: "Iwan Edi Putra, S.Pd., M.Pd.",
    kecamatan: "Nganjuk",
  },
];

async function findAuthUserByEmail(supabase, email) {
  let page = 1;
  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) throw error;
    const found = (data.users || []).find(
      (u) => (u.email || "").toLowerCase() === email.toLowerCase()
    );
    if (found) return found;
    if (!data.users || data.users.length < 200) return null;
    page++;
  }
}

async function main() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error("[ERROR] SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diatur di .env");
    process.exit(1);
  }
  if (!ADMIN_INITIAL_PASSWORD || ADMIN_INITIAL_PASSWORD.length < 8) {
    console.error(
      "[ERROR] ADMIN_INITIAL_PASSWORD wajib diatur di .env (minimal 8 karakter)."
    );
    process.exit(1);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  for (const admin of INITIAL_ADMINS) {
    const email = `${admin.username.toLowerCase()}@${INTERNAL_EMAIL_DOMAIN}`;
    let user = await findAuthUserByEmail(supabase, email);

    if (!user) {
      const { data, error } = await supabase.auth.admin.createUser({
        email,
        password: ADMIN_INITIAL_PASSWORD,
        email_confirm: true,
        user_metadata: {
          username: admin.username,
          full_name: admin.fullName,
          role: "admin",
          kecamatan: admin.kecamatan,
        },
      });
      if (error || !data.user) {
        console.error(`[GAGAL] Membuat auth user ${admin.username}:`, error?.message);
        continue;
      }
      user = data.user;
      console.log(`[BARU] Auth user dibuat: ${admin.username} (${email})`);
    } else {
      console.log(`[ADA] Auth user sudah terdaftar: ${admin.username} (${email})`);
    }

    const { error: profErr } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        username: admin.username,
        full_name: admin.fullName,
        role: "admin",
        kecamatan: admin.kecamatan,
        is_active: true,
      },
      { onConflict: "id" }
    );

    if (profErr) {
      console.error(`[GAGAL] Upsert profile ${admin.username}:`, profErr.message);
    } else {
      console.log(`[OK] Profil Admin aktif: ${admin.fullName} (NIP: ${admin.username})`);
    }
  }

  console.log("Selesai seeding akun Administrator.");
}

main().catch((err) => {
  console.error("[FATAL]", err);
  process.exit(1);
});
