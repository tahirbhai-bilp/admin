import { ButtonHTMLAttributes, ReactNode } from 'react';
import { Copy, Check, Loader2 } from 'lucide-react';
import { useState } from 'react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card p-5 sm:p-6 ${className}`}>{children}</div>;
}

export function SectionTitle({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-base font-semibold text-white sm:text-lg">{children}</h2>
      {hint && <p className="mt-0.5 text-sm text-slate-400">{hint}</p>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon,
  tone = 'mint',
  loading,
}: {
  label: string;
  value: number | string;
  icon: ReactNode;
  tone?: 'mint' | 'amber' | 'sky' | 'slate';
  loading?: boolean;
}) {
  const tones: Record<string, string> = {
    mint: 'bg-mint-500/10 text-mint-400 border-mint-500/25',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
    sky: 'bg-sky-500/10 text-sky-400 border-sky-500/25',
    slate: 'bg-slate-500/10 text-slate-300 border-slate-500/25',
  };
  return (
    <div className="card flex items-center gap-4 p-4 sm:p-5">
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${tones[tone]}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium uppercase tracking-wider text-slate-400">{label}</p>
        <p className="text-2xl font-bold text-white tabular-nums">
          {loading ? <Loader2 size={20} className="animate-spin text-slate-500" /> : value}
        </p>
      </div>
    </div>
  );
}

export function CopyButton({
  value,
  label,
  className = '',
  iconOnly = false,
}: {
  value: string;
  label?: string;
  className?: string;
  iconOnly?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };
  if (iconOnly) {
    return (
      <button
        onClick={copy}
        className={`rounded-lg p-2 text-slate-400 transition-colors hover:bg-night-600 hover:text-mint-300 ${className}`}
        title="Copy"
        aria-label="Copy"
      >
        {copied ? <Check size={15} className="text-mint-400" /> : <Copy size={15} />}
      </button>
    );
  }
  return (
    <button onClick={copy} className={`btn-ghost ${className}`}>
      {copied ? <Check size={16} className="text-mint-400" /> : <Copy size={16} />}
      {copied ? 'Copied' : (label ?? 'Copy')}
    </button>
  );
}

type ModalProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
};

export function Modal({ open, title, onClose, children, footer }: ModalProps) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="card w-full max-w-lg rounded-b-none sm:rounded-2xl max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-night-600 px-5 py-4">
          <h3 className="font-semibold text-white">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-night-600 hover:text-white"
            aria-label="Close"
          >
            <XIcon />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="border-t border-night-600 px-5 py-4">{footer}</div>}
      </div>
    </div>
  );
}

function XIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-400">
      <Loader2 size={16} className="animate-spin" />
      {label ?? 'Loading…'}
    </div>
  );
}

export function EmptyState({ icon, title, hint }: { icon: ReactNode; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-night-700 text-slate-500">
        {icon}
      </div>
      <p className="font-medium text-slate-300">{title}</p>
      {hint && <p className="max-w-sm text-sm text-slate-500">{hint}</p>}
    </div>
  );
}

export function PrimaryButton({
  children,
  loading,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  return (
    <button className="btn-primary" disabled={loading || rest.disabled} {...rest}>
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}
