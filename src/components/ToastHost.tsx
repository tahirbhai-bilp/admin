import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useToasts, type ToastKind } from '@/lib/toast';

const ICONS: Record<ToastKind, React.ReactNode> = {
  success: <CheckCircle2 size={18} className="text-mint-400" />,
  error: <AlertTriangle size={18} className="text-red-400" />,
  info: <Info size={18} className="text-sky-400" />,
};

export function ToastHost() {
  const { toasts, dismiss } = useToasts();
  return (
    <div className="fixed inset-x-0 top-3 z-[70] flex flex-col items-center gap-2 px-3 pointer-events-none sm:items-end sm:px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className="pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-xl border border-night-500 bg-night-800/95 px-3.5 py-3 shadow-card backdrop-blur"
        >
          <span className="mt-0.5 shrink-0">{ICONS[t.kind]}</span>
          <p className="flex-1 text-sm leading-snug text-slate-200">{t.message}</p>
          <button
            onClick={() => dismiss(t.id)}
            className="shrink-0 rounded-md p-1 text-slate-500 hover:text-slate-300"
            aria-label="Dismiss"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
