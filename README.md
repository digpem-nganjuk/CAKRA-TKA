# CAKRA-TKA — Bidang SD Dinas Pendidikan Kabupaten Nganjuk (Production Edition)

Aplikasi web skala produksi (**High-Concurrency, Aman, Multi-Platform**) untuk pemetaan capaian Tes Kemampuan Akademik (Bahasa Indonesia & Matematika), penetapan KKTP, diagnosis AI hybrid, rencana tindak lanjut terintegrasi Pengawas SD, cetak laporan A4 resmi, dan backup otomatis ke drive lokal Windows.

---

## 1. Struktur Folder Proyek

```text
CAKRA TKA/
├── api/
│   └── index.ts                      # Adapter Vercel Functions
├── api-core/
│   └── src/
│       ├── app.ts                    # Hono app portabel (Web Standard Request/Response)
│       ├── types.ts                  # Definisi tipe Env & AuthContext
│       ├── lib/
│       │   ├── audit.ts              # Pencatat audit_logs
│       │   ├── rateLimit.ts          # Rate limiter sliding-window (login, register, AI)
│       │   ├── supabase.ts           # Supabase Admin/Anon/User-scoped clients & mapping email
│       │   └── validators.ts         # Validasi Zod ketat (skor 0-100, sanitasi XSS)
│       ├── middleware/
│       │   └── auth.ts               # Verifikasi JWT & RBAC (lembaga/pengawas/admin)
│       └── routes/
│           ├── admin.ts              # Manajemen akun, reset password, audit logs, ekspor Kab.
│           ├── analyze.ts            # Analisis AI Hybrid (Gemini API + fallback lokal)
│           ├── auth.ts               # Login (NPSN/NIP), Register, Refresh, Me
│           ├── records.ts            # CRUD skor, KKTP, catatan pengawas, ceklis aksi
│           └── schools.ts            # Rekap server-side pagination, search, assignments
├── backup-service/
│   ├── .env.example                  # Konfigurasi backup lokal Windows
│   ├── package.json
│   ├── backup-db.js                  # Tarik 6 tabel -> ZIP + XLSX -> retensi 30 hari + log
│   ├── restore-db.js                 # Pemulihan dari arsip ZIP dengan verifikasi SHA-256
│   ├── start-backup.bat              # Eksekusi backup 1-klik
│   └── setup-auto-backup.ps1         # Registrasi Windows Task Scheduler (harian 17:00 WIB)
├── functions/
│   └── api/
│       └── [[path]].ts               # Adapter Cloudflare Pages Functions
├── netlify/
│   └── functions/
│       └── api.ts                    # Adapter Netlify Functions v2
├── scripts/
│   ├── seed-admin.js                 # Seeder akun Admin awal (tanpa password hardcoded)
│   └── migrate-from-sheets.js        # Migrasi aman dari Google Sheets Apps Script ke Supabase
├── server/
│   └── dev.ts                        # Server API lokal (Node port 8787)
├── shared/
│   └── masterData.ts                 # 20 Kecamatan Nganjuk, 30 Indikator BI, 30 Indikator MTK
├── src/
│   ├── components/                   # Komponen React modular + PrintReport A4 + AdminPanel
│   ├── context/                      # AuthContext & ToastContext
│   ├── lib/                          # API client, DemoMemoryStore terisolasi, Excel helpers
│   ├── App.tsx
│   ├── index.css                     # Tailwind + gaya cetak A4 (@media print)
│   ├── main.tsx
│   └── types.ts
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql    # Skema PostgreSQL, Indeks, Trigger & RLS Ketat
├── .env.example
├── netlify.toml
├── package.json
├── tailwind.config.js
├── tsconfig.json
├── vercel.json
├── vite.config.ts
└── wrangler.toml
```

---

## 2. Pengaturan Database Supabase

1. Buat project baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor**, salin seluruh isi [001_initial_schema.sql](supabase/migrations/001_initial_schema.sql), lalu klik **Run**.
3. Ambil kunci dari **Project Settings -> API** dan Connection Pooler (Transaction mode, port `6543`) dari **Database -> Connection String**:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (khusus backend & skrip lokal, **jangan pernah** ditaruh di frontend)
   - `SUPABASE_DB_POOLER_URL`

---

## 3. Menjalankan Secara Lokal

> **Tip Khusus Windows (Google Drive):** Virtual drive Google Drive (`H:\My Drive\...`) tidak stabil untuk ekstraksi ribuan file `node_modules` saat menjalankan `npm install`. Salin proyek (atau jalankan `backup-service`) dari folder NTFS lokal seperti `C:\Projects\cakra-tka` untuk pengembangan lokal, sedangkan output `BACKUP_DIR=H:\CAKRA TKA` tetap dapat diarahkan ke drive `H:\`. Jika PowerShell memblokir `npm.ps1`, gunakan `npm.cmd` / `npx.cmd`.

1. Salin `.env.example` menjadi `.env` dan isi nilai Supabase serta `ADMIN_INITIAL_PASSWORD`.
2. Pasang dependensi dan buat akun Admin awal:
   ```powershell
   npm.cmd install
   npm.cmd run seed:admin
   ```
3. Jalankan Frontend + Backend API secara bersamaan:
   ```powershell
   npm.cmd run dev
   ```
   - Frontend: `http://localhost:5173`
   - API Health: `http://localhost:8787/api/health`

---

## 4. Migrasi Data dari Google Sheets

1. Isi `APPS_SCRIPT_URL` di `.env` (atau ekspor JSON ke file lokal).
2. Lakukan simulasi (*dry-run*) terlebih dahulu:
   ```powershell
   node scripts/migrate-from-sheets.js --dry-run
   ```
3. Jalankan migrasi sebenarnya:
   ```powershell
   npm.cmd run migrate:sheets
   ```
   > Jika terdapat password lama di Google Sheets yang kurang dari 6 karakter, skrip otomatis membuatkan password sementara dan menyimpannya ke file `migration-report-*.json` (abaikan/jangan unggah ke Git).

---

## 5. Multi-Platform Deployment

Pastikan seluruh variabel lingkungan (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `INTERNAL_EMAIL_DOMAIN`, `ALLOWED_ORIGINS`) sudah dimasukkan di dashboard hosting masing-masing:

- **Vercel:** Hubungkan repositori Git atau jalankan `vercel --prod`. Konfigurasi otomatis membaca `vercel.json` dan `api/index.ts`.
- **Netlify:** Hubungkan repositori Git atau jalankan `netlify deploy --prod`. Konfigurasi otomatis membaca `netlify.toml` dan `netlify/functions/api.ts`.
- **Cloudflare Pages:** Jalankan `npm.cmd run build` lalu `npx.cmd wrangler pages deploy dist` (atau hubungkan Git dengan build command `npm run build` dan output `dist`). Konfigurasi membaca `wrangler.toml` dan `functions/api/[[path]].ts`.

---

## 6. Backup Database Otomatis ke `H:\CAKRA TKA` (Windows)

1. Masuk ke folder `backup-service/`, salin `.env.example` menjadi `.env`, dan isi `SUPABASE_URL` serta `SUPABASE_SERVICE_ROLE_KEY`.
2. Untuk backup 1-klik kapan saja, klik ganda **`backup-service\start-backup.bat`**. Hasil tersimpan di:
   - `H:\CAKRA TKA\backups\YYYY-MM-DD_HH-mm\cakra_tka_backup_*.zip` (JSON terkompresi + SHA-256 checksum)
   - `H:\CAKRA TKA\backups\YYYY-MM-DD_HH-mm\cakra_tka_rekap_*.xlsx` (Arsip Excel Dinas)
   - `H:\CAKRA TKA\backup.log`
3. Untuk mengaktifkan jadwal backup harian otomatis pukul 17.00 WIB di **Windows Task Scheduler**, jalankan PowerShell di folder `backup-service\`:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\setup-auto-backup.ps1
   ```
4. Untuk memulihkan (*restore*) dari arsip `.zip`:
   ```powershell
   cd backup-service
   node restore-db.js --zip="H:\CAKRA TKA\backups\<TANGGAL>\cakra_tka_backup_<TANGGAL>.zip" --dry-run
   node restore-db.js --zip="H:\CAKRA TKA\backups\<TANGGAL>\cakra_tka_backup_<TANGGAL>.zip" --yes
   ```
