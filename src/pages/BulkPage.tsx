import { useState } from 'react';
import { Layers, Loader2, Sparkles, ShieldAlert, CheckCircle2, XCircle } from 'lucide-react';
import { useAuth } from '@/lib/authStore';
import { generateBulk } from '@/lib/generate';
import { CopyButton, Card, SectionTitle, PrimaryButton, EmptyState } from '@/components/ui';
import { toast } from '@/lib/toast';
import { useGenerationLock } from '@/hooks/useStats';
import type { BulkProgress, GeneratedCode } from '@/lib/types';

const LIMITS = { master: 5000, admin: 20 } as const;

export default function BulkPage() {
  const profile = useAuth((s) => s.profile)!;
  const max = profile.role === 'master' ? LIMITS.master : LIMITS.admin;
  const [refreshKey, setRefreshKey] = useState(0);
  const unused = useGenerationLock(profile.role === 'master' ? null : profile.uid, refreshKey);
  const [qty, setQty] = useState('10');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<BulkProgress | null>(null);
  const [results, setResults] = useState<GeneratedCode[] | null>(null);

  const blocked = profile.role !== 'master' && (unused === null ? false : unused > 0);
  const qtyNum = parseInt(qty, 10) || 0;
  const validQty = qtyNum >= 1 && qtyNum <= max;

  const run = async () => {
    if (!validQty) return;
    setBusy(true);
    setResults(null);
    setProgress({ total: qtyNum, saved: 0, failed: 0, phase: 'hashing' });
    try {
      const res = await generateBulk(profile.uid, qtyNum, setProgress);
      setResults(res);
      setRefreshKey((k) => k + 1);
      const okCount = res.filter((r) => r.saved).length;
      const failCount = res.length - okCount;
      if (failCount === 0) toast('success', `${okCount} secrets generated and saved.`);
      else toast('error', `${okCount} saved, ${failCount} failed. Only saved codes are shown.`);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Bulk generation failed.');
    } finally {
      setBusy(false);
    }
  };

  const savedResults = results?.filter((r) => r.saved) ?? [];
  const allSavedText = savedResults.map((r) => r.code).join('\n');
  const done = progress?.phase === 'done';

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Card>
        <SectionTitle
          hint={`Generate up to ${max.toLocaleString()} secrets per operation. Written to Firestore in safe batches of 450.`}
        >
          Bulk Generate
        </SectionTitle>

        {blocked && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-amber-400" />
            <div className="text-sm leading-relaxed">
              <p className="font-semibold text-amber-300">Generation locked</p>
              <p className="text-amber-200/80">
                You have {unused} unused secret{unused === 1 ? '' : 's'}. All of your secrets must be
                redeemed before you can generate more.
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="label" htmlFor="bulk-qty">Quantity (1–{max.toLocaleString()})</label>
            <input
              id="bulk-qty"
              type="number"
              min={1}
              max={max}
              inputMode="numeric"
              className="input"
              value={qty}
              onChange={(e) => setQty(e.target.value.replace(/[^0-9]/g, ''))}
              disabled={busy}
            />
          </div>
          <div
            className="flex gap-1.5"
            role="group"
            aria-label="Quick quantity"
          >
            {[10, 20, 50, 100].filter((n) => n <= max).map((n) => (
              <button
                key={n}
                onClick={() => setQty(String(n))}
                disabled={busy}
                className="rounded-lg border border-night-500 bg-night-800 px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:border-mint-500/50 hover:text-mint-300 disabled:opacity-50"
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={run}
          disabled={busy || blocked || !validQty}
          className="btn-primary mt-5 w-full py-3.5 text-base"
        >
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
          {busy
            ? progress
              ? `${progress.phase === 'hashing' ? 'Hashing' : 'Writing'}… ${progress.saved + progress.failed}/${progress.total}`
              : 'Working…'
            : `Generate ${validQty ? qtyNum.toLocaleString() : ''} Secrets`}
        </button>

        {busy && progress && (
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-night-700">
            <div
              className="h-full rounded-full bg-mint-500 transition-all duration-300"
              style={{ width: `${Math.round(((progress.saved + progress.failed) / progress.total) * 100)}%` }}
            />
          </div>
        )}
      </Card>

      {done && progress && (
        <div className="grid grid-cols-2 gap-4">
          <div className="card flex items-center gap-3 p-4">
            <CheckCircle2 size={20} className="text-mint-400" />
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400">Saved</p>
              <p className="text-xl font-bold text-mint-300">{progress.saved}</p>
            </div>
          </div>
          <div className="card flex items-center gap-3 p-4">
            <XCircle size={20} className="text-red-400" />
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400">Failed</p>
              <p className="text-xl font-bold text-red-300">{progress.failed}</p>
            </div>
          </div>
        </div>
      )}

      {savedResults.length > 0 && (
        <Card>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SectionTitle hint="Plaintext codes are shown only once, right now. Copy them before leaving.">
              Generated Codes ({savedResults.length})
            </SectionTitle>
            <CopyButton value={allSavedText} label="Copy All" className="shrink-0" />
          </div>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {savedResults.map((r) => (
              <li
                key={r.hash}
                className="flex items-center justify-between gap-3 rounded-xl border border-night-600 bg-night-800 px-4 py-2.5"
              >
                <span className="font-mono text-lg font-semibold tracking-widest text-mint-300">
                  {r.code}
                </span>
                <CopyButton value={r.code} iconOnly />
              </li>
            ))}
          </ul>
        </Card>
      )}

      {results && savedResults.length === 0 && !busy && (
        <Card>
          <EmptyState
            icon={<Layers size={22} />}
            title="No codes were saved"
            hint="Every write failed. Check your connection and try again — no codes were consumed."
          />
        </Card>
      )}
    </div>
  );
}
