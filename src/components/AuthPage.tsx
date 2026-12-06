import React, { useState } from "react";
import {
  ArrowRight,
  Award,
  Eye,
  EyeOff,
  Info,
  Lock,
  LogIn,
  PlayCircle,
  School,
  User,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { KECAMATAN_NGANJUK } from "../../shared/masterData";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export function AuthPage() {
  const { login, register, loginDemo } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<"login" | "register">("login");
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [showRegPw, setShowRegPw] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Login fields
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register fields
  const [regRole, setRegRole] = useState<"lembaga" | "pengawas">("lembaga");
  const [regUsername, setRegUsername] = useState("");
  const [regFullName, setRegFullName] = useState("");
  const [regKecamatan, setRegKecamatan] = useState("");
  const [regPassword, setRegPassword] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginUsername.trim() || !loginPassword) {
      showToast("Masukkan Username (NPSN/NIP) dan Kata Sandi.", "warning");
      return;
    }

    setIsSubmitting(true);
    try {
      await login(loginUsername.trim(), loginPassword);
      showToast("Berhasil masuk ke CAKRA-TKA!", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal masuk ke aplikasi.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regUsername.trim() || !regFullName.trim() || !regKecamatan || !regPassword) {
      showToast("Harap lengkapi seluruh kolom pendaftaran.", "warning");
      return;
    }
    if (regPassword.length < 6) {
      showToast("Kata sandi minimal 6 karakter demi keamanan akun.", "warning");
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        role: regRole,
        username: regUsername.trim(),
        fullName: regFullName.trim(),
        kecamatan: regKecamatan,
        password: regPassword,
      });
      showToast("Registrasi berhasil! Silakan masuk menggunakan NPSN/NIP Anda.", "success");
      setLoginUsername(regUsername.trim());
      setRegUsername("");
      setRegFullName("");
      setRegKecamatan("");
      setRegPassword("");
      setTab("login");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal mendaftarkan akun.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="max-w-5xl mx-auto">
      <div className="bg-white rounded-3xl shadow-xl border border-red-100 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Panel Informasi & Demo */}
        <div className="lg:col-span-5 bg-gradient-to-br from-sdred-950 via-sdred-800 to-red-700 p-6 sm:p-8 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-bold mb-5 border border-white/20 text-amber-300">
              <Award className="w-3.5 h-3.5" />
              <span>Bidang Sekolah Dasar • Kab. Nganjuk</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display leading-snug mb-3">
              Pemetaan &amp; Tindak Lanjut Capaian TKA SD
            </h2>
            <p className="text-xs sm:text-sm text-red-100 leading-relaxed mb-6">
              Sistem analisis rata-rata Tes Kemampuan Akademik (Bahasa Indonesia &amp; Matematika) terintegrasi database <strong>Supabase PostgreSQL</strong> dan <strong>Asisten AI Pedagogis</strong>.
            </p>

            {/* Menu Demo Terisolasi */}
            <div className="bg-black/25 backdrop-blur-sm border border-white/15 rounded-2xl p-4 mb-6">
              <div className="flex items-center gap-2 mb-2.5">
                <PlayCircle className="w-4 h-4 text-amber-300" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Akses Demo Cepat (Tanpa Daftar)
                </span>
              </div>
              <p className="text-[11px] text-red-100 mb-3 leading-relaxed">
                Coba simulasi aplikasi di sandbox memori secara langsung (tidak menulis ke database produksi):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    loginDemo("lembaga");
                    showToast("Masuk ke Mode Demo Lembaga SD (Sandbox)", "info");
                  }}
                  className="w-full py-2.5 px-3.5 rounded-xl bg-white hover:bg-red-50 text-sdred-900 font-extrabold text-xs shadow-md transition flex items-center justify-between cursor-pointer active:scale-95"
                >
                  <span className="flex items-center gap-2">
                    <School className="w-4 h-4 text-sdred-700" />
                    <span>Demo Akun Lembaga (SD)</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-sdred-600" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    loginDemo("pengawas");
                    showToast("Masuk ke Mode Demo Pengawas SD (Sandbox)", "info");
                  }}
                  className="w-full py-2.5 px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-red-950 font-extrabold text-xs shadow-md transition flex items-center justify-between cursor-pointer active:scale-95"
                >
                  <span className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-red-950" />
                    <span>Demo Akun Pengawas SD</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-red-950" />
                </button>
              </div>
            </div>

            <div className="space-y-2.5 text-xs text-red-50">
              <div className="flex items-start gap-2.5 bg-white/10 p-2.5 rounded-xl">
                <Info className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-white">Ketentuan Login:</span>{" "}
                  Lembaga masuk dengan <strong>NPSN</strong>, Pengawas masuk dengan <strong>NIP/Username</strong>, dan Admin masuk menggunakan <strong>NIP</strong>.
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-6 pt-4 border-t border-white/15 text-[11px] text-red-200 flex items-center justify-between">
            <span>Arsitektur: Cloud &amp; RLS Aman</span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Siap Digunakan
            </span>
          </div>
        </div>

        {/* Panel Form Login / Registrasi */}
        <div className="lg:col-span-7 p-5 sm:p-10 flex flex-col justify-center">
          <div className="flex p-1.5 bg-red-50 rounded-2xl mb-6 border border-red-100">
            <button
              type="button"
              onClick={() => setTab("login")}
              className={`flex-1 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition cursor-pointer ${
                tab === "login"
                  ? "bg-sdred-700 text-white shadow-sm"
                  : "text-sdred-800 hover:bg-red-100/70"
              }`}
            >
              Masuk Aplikasi
            </button>
            <button
              type="button"
              onClick={() => setTab("register")}
              className={`flex-1 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition cursor-pointer ${
                tab === "register"
                  ? "bg-sdred-700 text-white shadow-sm"
                  : "text-sdred-800 hover:bg-red-100/70"
              }`}
            >
              Registrasi Akun
            </button>
          </div>

          {tab === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Username (NPSN / NIP / Username Pengawas)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-sdred-600">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    required
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="Masukkan NPSN atau NIP Anda"
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sdred-600 focus:border-transparent outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Kata Sandi (Password)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-sdred-600">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type={showLoginPw ? "text" : "password"}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="w-full pl-10 pr-11 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sdred-600 focus:border-transparent outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPw((v) => !v)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-sdred-700"
                    aria-label="Lihat kata sandi"
                  >
                    {showLoginPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-4 bg-sdred-700 hover:bg-sdred-800 disabled:opacity-60 text-white font-extrabold rounded-xl shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{isSubmitting ? "Memverifikasi Akun..." : "Masuk ke CAKRA-TKA"}</span>
                </button>
              </div>

              <p className="text-center text-xs text-slate-500 pt-2">
                Belum memiliki akun Lembaga atau Pengawas?{" "}
                <button
                  type="button"
                  onClick={() => setTab("register")}
                  className="text-sdred-700 font-extrabold hover:underline"
                >
                  Daftar di sini
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  Pilih Peran Pendaftaran:
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="cursor-pointer">
                    <input
                      type="radio"
                      name="regRole"
                      value="lembaga"
                      checked={regRole === "lembaga"}
                      onChange={() => setRegRole("lembaga")}
                      className="peer sr-only"
                    />
                    <div className="p-3 rounded-xl border-2 border-slate-200 peer-checked:border-sdred-700 peer-checked:bg-red-50/80 flex items-center gap-2.5 transition">
                      <School className="w-5 h-5 text-sdred-700 shrink-0" />
                      <div>
                        <span className="block text-sm font-extrabold text-slate-800">Lembaga</span>
                        <span className="block text-[11px] text-slate-500">Sekolah Dasar</span>
                      </div>
                    </div>
                  </label>
                  <label className="cursor-pointer">
                    <input
                      type="radio"
                      name="regRole"
                      value="pengawas"
                      checked={regRole === "pengawas"}
                      onChange={() => setRegRole("pengawas")}
                      className="peer sr-only"
                    />
                    <div className="p-3 rounded-xl border-2 border-slate-200 peer-checked:border-amber-600 peer-checked:bg-amber-50/80 flex items-center gap-2.5 transition">
                      <UserCheck className="w-5 h-5 text-amber-700 shrink-0" />
                      <div>
                        <span className="block text-sm font-extrabold text-slate-800">Pengawas</span>
                        <span className="block text-[11px] text-slate-500">Pengawas SD</span>
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {regRole === "lembaga"
                      ? "NPSN (Sebagai Username)"
                      : "NIP / Username Pengawas"}{" "}
                    <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder={
                      regRole === "lembaga" ? "Contoh: 20538123" : "Masukkan NIP atau Username"
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sdred-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {regRole === "lembaga"
                      ? "Nama Satuan Pendidikan"
                      : "Nama Lengkap & Gelar Pengawas"}{" "}
                    <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    placeholder={
                      regRole === "lembaga"
                        ? "Contoh: SD Negeri 1 Nganjuk"
                        : "Contoh: Drs. Ahmad Fauzi, M.Pd."
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sdred-600 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {regRole === "lembaga"
                    ? "Kecamatan (Kabupaten Nganjuk)"
                    : "Kecamatan Wilayah Binaan Utama"}{" "}
                  <span className="text-red-600">*</span>
                </label>
                <select
                  required
                  value={regKecamatan}
                  onChange={(e) => setRegKecamatan(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sdred-600 outline-none"
                >
                  <option value="">-- Pilih Kecamatan (Urut Abjad) --</option>
                  {KECAMATAN_NGANJUK.map((k) => (
                    <option key={k} value={k}>
                      Kecamatan {k}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Buat Kata Sandi (Password) <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showRegPw ? "text" : "password"}
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-3.5 py-2.5 pr-10 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sdred-600 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPw((v) => !v)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-sdred-700"
                    aria-label="Lihat kata sandi"
                  >
                    {showRegPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-4 bg-sdred-800 hover:bg-sdred-900 disabled:opacity-60 text-white font-extrabold rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{isSubmitting ? "Mendaftarkan Akun..." : "Daftarkan Akun Sekarang"}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
