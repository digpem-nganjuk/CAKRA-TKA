import { BookOpen, Calculator, LayoutGrid, ShieldCheck, Sparkles } from "lucide-react";

export type DashboardTab = "bind" | "mtk" | "ai" | "rekap" | "admin";

interface MobileBottomNavProps {
  activeTab: DashboardTab;
  onChangeTab: (tab: DashboardTab) => void;
  showRekap: boolean;
  showAdmin: boolean;
}

export function MobileBottomNav({
  activeTab,
  onChangeTab,
  showRekap,
  showAdmin,
}: MobileBottomNavProps) {
  const btnCls = (tab: DashboardTab) =>
    `flex-1 flex flex-col items-center justify-center py-1 ${
      activeTab === tab ? "text-sdred-700 font-extrabold" : "text-slate-500 font-semibold"
    }`;

  return (
    <nav className="no-print sm:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-red-100 shadow-[0_-4px_15px_rgba(0,0,0,0.06)] z-40 px-1 py-1.5">
      <div className="flex items-center justify-around">
        <button type="button" onClick={() => onChangeTab("bind")} className={btnCls("bind")}>
          <BookOpen className="w-5 h-5 mb-0.5" />
          <span className="text-[10px]">B. Indo</span>
        </button>
        <button type="button" onClick={() => onChangeTab("mtk")} className={btnCls("mtk")}>
          <Calculator className="w-5 h-5 mb-0.5" />
          <span className="text-[10px]">MTK</span>
        </button>
        <button type="button" onClick={() => onChangeTab("ai")} className={btnCls("ai")}>
          <Sparkles className="w-5 h-5 mb-0.5" />
          <span className="text-[10px]">AI &amp; Aksi</span>
        </button>
        {showRekap && (
          <button type="button" onClick={() => onChangeTab("rekap")} className={btnCls("rekap")}>
            <LayoutGrid className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Rekap SD</span>
          </button>
        )}
        {showAdmin && (
          <button type="button" onClick={() => onChangeTab("admin")} className={btnCls("admin")}>
            <ShieldCheck className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Admin</span>
          </button>
        )}
      </div>
    </nav>
  );
}
