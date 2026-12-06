export function Footer() {
  return (
    <footer className="no-print bg-sdred-950 text-red-100 border-t border-red-900 mt-10 mb-14 sm:mb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <img
            src="https://iili.io/o9YF4hG.png"
            alt="Logo Footer"
            className="h-9 w-9 object-contain bg-white rounded-xl p-1 shrink-0"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
          <div>
            <p className="text-xs font-extrabold text-white tracking-wide uppercase">
              CAKRA-TKA — Dinas Pendidikan Kabupaten Nganjuk Bidang Sekolah Dasar
            </p>
            <p className="text-xs text-amber-300 font-semibold mt-0.5">
              Diinisiasi oleh: Bachrul Mujib, S.Pd.,M.Pd./ Pengawas Sekolah Dasar Dinas Pendidikan Kabupaten Nganjuk
            </p>
          </div>
        </div>
        <div className="text-[11px] text-red-300 shrink-0">
          &copy; 2026 Bidang SD • Kabupaten Nganjuk
        </div>
      </div>
    </footer>
  );
}
