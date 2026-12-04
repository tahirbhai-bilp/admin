import { useCallback, useEffect, useState } from 'react';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/authStore';
import { useStats } from '@/hooks/useStats';
import { fetchStats } from '@/lib/secrets';
import { Card, EmptyState, Spinner, StatCard } from '@/components/ui';
import { KeyRound, CheckCircle2, Clock } from 'lucide-react';
import type { AdminProfile, Stats } from '@/lib/types';

/**
 * Master-only section: one tab per administrator, showing that admin's own
 * stats and record list. Records themselves open in the All Secrets page
 * pre-filtered via the callback.
 */
export default function AdminDashboards({ onFilterSecrets }: { onFilterSecrets: (uid: string | null) => void }) {
  const profile = useAuth((s) => s.profile)!;
  const [admins, setAdmins] = useState<AdminProfile[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const load = useCallback(async () => {
    const snap = await getDocs(query(collection(db, 'admins'), orderBy('createdAt', 'asc')));
    const list: AdminProfile[] = snap.docs.map((d) => {
      const v = d.data();
      return {
        uid: d.id,
        email: v.email ?? '',
        role: v.role === 'master' ? 'master' : 'admin',
        active: v.active !== false,
        createdAt: v.createdAt ?? null,
      };
    });
    setAdmins(list);
    setSelected((s) => s ?? profile.uid);
  }, [profile.uid]);

  useEffect(() => {
    load();
  }, [load]);

  if (admins === null) return <Spinner label="Loading admin dashboards…" />;

  const sel = admins.find((a) => a.uid === selected) ?? null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-white sm:text-2xl">Admin Dashboards</h1>
        <p className="text-sm text-slate-400">Switch between every administrator's individual view.</p>
      </div>

      <div className="flex gap-2 overflow-x-auto scroll-slim pb-1">
        {admins.map((a) => (
          <button
            key={a.uid}
            onClick={() => setSelected(a.uid)}
            className={`shrink-0 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
              selected === a.uid
                ? 'border-mint-500/60 bg-mint-500/10 text-mint-300'
                : 'border-night-500 bg-night-800 text-slate-300 hover:border-night-500/80 hover:text-white'
            }`}
          >
            {a.role === 'master' ? '★ ' : ''}{a.email}
            {!a.active && ' (disabled)'}
          </button>
        ))}
      </div>

      {sel && <DashboardView uid={sel.uid === profile.uid ? null : sel.uid} email={sel.email} onFilterSecrets={onFilterSecrets} />}
    </div>
  );
}

function DashboardView({
  uid,
  email,
  onFilterSecrets,
}: {
  uid: string | null;
  email: string;
  onFilterSecrets: (uid: string | null) => void;
}) {
  const { stats, loading } = useStats(uid, 0);
  return (
    <div className="space-y-4">
      <Card className="flex flex-col gap-1 p-5">
        <p className="text-xs uppercase tracking-wider text-slate-400">Administrator</p>
        <p className="break-all font-semibold text-white">{email}</p>
      </Card>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Generated" value={stats?.total ?? 0} loading={loading && !stats} icon={<KeyRound size={20} />} />
        <StatCard label="Used" value={stats?.used ?? 0} loading={loading && !stats} icon={<CheckCircle2 size={20} />} tone="sky" />
        <StatCard label="Unused" value={stats?.unused ?? 0} loading={loading && !stats} icon={<Clock size={20} />} tone="amber" />
      </div>
      <button onClick={() => onFilterSecrets(uid)} className="btn-ghost">
        Open these records in the secrets table
      </button>
    </div>
  );
}
