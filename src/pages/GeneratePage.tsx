import { useState } from 'react';
import { KeyRound, Loader2, Sparkles, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/lib/authStore';
import { generateSingle } from '@/lib/generate';
import { sha256Hex } from '@/lib/crypto';
import { CopyButton, Card, SectionTitle, PrimaryButton } from '@/components/ui';
import { toast } from '@/lib/toast';
import { useGenerationLock } from '@/hooks/useStats';
import type { GeneratedCode } from '@/lib/types';

export default function GeneratePage() {
  const profile = useAuth((s) => s.profile)!;
  const [refreshKey, setRefreshKey] = useState(0);
  const unused = useGenerationLock(profile.role === 'master' ? null : profile.uid, refreshKey);
  const [result, setResult] = useState<GeneratedCode | null>(null);
  const [busy, setBusy] = useState(false);

  const blocked = profile.role !== 'master' && (unused === null ? false : unused > 0);

  const run = async () => {
    setBusy(true);
    setResult(null);
    try {
      const r = await generateSingle(profile.uid);
      if (r.saved) {
        setResult(r);
        setRefreshKey((k) => k + 1);
        toast('success', 'Secret generated and saved. Copy it now — it will not be shown again.');
      } else {
        toast('error', r.error ?? 'Generation failed.');
      }
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Generation failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Card>
        <SectionTitle hint="Exactly 6 characters with uppercase, lowercase, digit and safe symbol. Only the SHA-256 hash is stored.">
          Generate Secret
        </SectionTitle>

        {blocked && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-amber-400" />
            <div className="text-sm leading-relaxed">
              <p className="font-semibold text-amber-300">Generation locked</p>
              <p className="text-amber-200/80">
                You have {unused} unused secret{unused === 1 ? '' : 's'} remaining. Generate again once
                all of your secrets have been redeemed.
              </p>
            </div>
          </div>
        )}

        <button onClick={run} disabled={busy || blocked} className="btn-primary w-full py-3.5 text-base">
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
          {busy ? 'Generating…' : 'Generate New Secret'}
        </button>
      </Card>

      {result && result.saved && (
        <Card className="border-mint-500/40 shadow-glow">
          <div className="flex flex-col items-center gap-4 py-2 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-mint-500/10 border border-mint-500/30">
              <KeyRound size={26} className="text-mint-400" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
              Your secret code — shown only now
            </p>
            <p className="font-mono text-4xl font-bold tracking-[0.3em] text-mint-300 sm:text-5xl">
              {result.code}
            </p>
            <div className="flex flex-col items-center gap-2">
              <CopyButton value={result.code} label="Copy Code" className="px-6 py-2.5" />
              <p className="max-w-sm text-xs leading-relaxed text-slate-500">
                Store this code somewhere safe. Once you leave this screen the plaintext cannot be
                recovered — only its SHA-256 hash exists in the database.
              </p>
            </div>
            <p className="break-all rounded-lg bg-night-800 px-3 py-2 font-mono text-[11px] text-slate-500">
              hash: {result.hash}
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}
