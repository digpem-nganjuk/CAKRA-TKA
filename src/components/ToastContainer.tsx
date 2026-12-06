import { AlertOctagon, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useToast, type ToastType } from "../context/ToastContext";

const STYLE_MAP: Record<ToastType, string> = {
  success: "bg-emerald-700 text-white border-emerald-500",
  error: "bg-red-800 text-white border-red-500",
  warning: "bg-amber-500 text-red-950 border-amber-300",
  info: "bg-slate-900 text-white border-slate-700",
};

function ToastIcon({ type }: { type: ToastType }) {
  if (type === "success") return <CheckCircle2 className="w-4 h-4 shrink-0" />;
  if (type === "error") return <AlertOctagon className="w-4 h-4 shrink-0" />;
  if (type === "warning") return <AlertTriangle className="w-4 h-4 shrink-0" />;
  return <Info className="w-4 h-4 shrink-0" />;
}

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  return (
    <div className="no-print fixed top-3 left-3 right-3 sm:left-auto sm:right-4 sm:top-4 z-50 flex flex-col gap-2 sm:max-w-sm pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs sm:text-sm font-bold transition-all duration-300 ${STYLE_MAP[t.type]}`}
        >
          <ToastIcon type={t.type} />
          <span className="flex-1">{t.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="opacity-70 hover:opacity-100 p-0.5"
            aria-label="Tutup notifikasi"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
