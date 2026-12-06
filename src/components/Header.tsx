import { LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export function Header() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const handleLogout = () => {
    logout();
    showToast("Anda telah keluar dari aplikasi.", "info");
  };

  const roleSubtitle = user
    ? user.role === "admin"
      ? `NIP: ${user.username}`
      : user.role === "pengawas"
      ? `Pengawas SD • Kec. ${user.kecamatan}`
      : `NPSN: ${user.username} • Kec. ${user.kecamatan}`
    : "";

  return (
    <header className="no-print bg-gradient-to-r from-sdred-950 via-sdred-800 to-sdred-700 text-white shadow-lg sticky top-0 z-40 border-b border-red-900/40">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          <div className="bg-white p-1.5 rounded-xl shadow-md shrink-0 flex items-center justify-center">
            <img
              src="https://iili.io/o9YF4hG.png"
              alt="Logo CAKRA-TKA"
              className="h-9 w-9 sm:h-11 sm:w-11 object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src =
                  "https://placehold.co/48x48/991b1b/ffffff?text=SD";
              }}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-xl font-extrabold tracking-tight font-display truncate">
                CAKRA-TKA
              </h1>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400 text-red-950 uppercase tracking-wider shrink-0">
                Bidang SD
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-red-100 font-medium truncate">
              Catatan Analisis Kompetensi &amp; Rekomendasi Aksi TKA
            </p>
            <p className="hidden sm:block text-[10px] text-amber-200/90 uppercase tracking-wider font-semibold mt-0.5">
              Dinas Pendidikan Kabupaten Nganjuk • Bidang Sekolah Dasar
            </p>
          </div>
        </div>

        {user && (
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="text-right hidden md:block">
              <p className="text-sm font-bold text-white leading-tight">{user.fullName}</p>
              <p className="text-xs text-red-200 font-medium">{roleSubtitle}</p>
            </div>
            <span className="px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-extrabold bg-white/15 border border-white/25 text-white uppercase">
              {user.role}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 bg-red-950/80 hover:bg-red-950 border border-red-400/30 text-white px-3 py-2 rounded-xl text-xs font-bold shadow-sm transition cursor-pointer active:scale-95"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
