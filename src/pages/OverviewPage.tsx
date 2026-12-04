import { KeyRound, CheckCircle2, Clock, Users, UserCog, LayoutDashboard } from 'lucide-react';
import { useAuth } from '@/lib/authStore';
import { useStats } from '@/hooks/useStats';
import { StatCard } from '@/components/ui';
import type { Page } from '@/lib/types';

export default function OverviewPage({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const profile = useAuth((s) => s.profile)!;
  const isMaster = profile.role === 'master';
  const { stats, loading } = useStats(isMaster ? null : profile.uid, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold text-white sm:text-2xl">
          {isMaster ? 'Master Overview' : 'My Dashboard'}
        </h1>
        <p className="text-sm text-slate-400">
          {isMaster
            ? 'Fleet-wide secret statistics across every administrator.'
            : 'Your personal secret generation and redemption activity.'}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label={isMaster ? 'Total Secrets Created' : 'My Total Secrets'}
          value={stats?.total ?? 0}
          loading={loading && !stats}
          icon={<KeyRound size={20} />}
        />
        <StatCard
          label={isMaster ? 'Total Secrets Used' : 'My Used Secrets'}
          value={stats?.used ?? 0}
          loading={loading && !stats}
          icon={<CheckCircle2 size={20} />}
          tone="sky"
        />
        <StatCard
          label={isMaster ? 'Total Secrets Unused' : 'My Unused Secrets'}
          value={stats?.unused ?? 0}
          loading={loading && !stats}
          icon={<Clock size={20} />}
          tone="amber"
        />
        {isMaster && (
          <>
            <StatCard
              label="Total Administrators"
              value="—"
              icon={<Users size={20} />}
              tone="slate"
            />
            <StatCard
              label="Total Normal Admins"
              value="—"
              icon={<UserCog size={20} />}
              tone="slate"
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <QuickLink
          title="Generate Secret"
          desc="Create a single secure 6-character code."
          onClick={() => onNavigate('generate')}
        />
        <QuickLink
          title="Bulk Generate"
          desc={isMaster ? 'Generate up to 5,000 codes at once.' : 'Generate up to 20 codes at once.'}
          onClick={() => onNavigate('bulk')}
        />
        <QuickLink
          title={isMaster ? 'All Secrets' : 'My Secrets'}
          desc="Browse, filter, search and manage records."
          onClick={() => onNavigate('secrets')}
        />
      </div>
    </div>
  );
}

function QuickLink({ title, desc, onClick }: { title: string; desc: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="card group flex items-start gap-3 p-5 text-left transition-colors hover:border-mint-500/50"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint-500/10 text-mint-400 transition-colors group-hover:bg-mint-500/20">
        <LayoutDashboard size={18} />
      </div>
      <div>
        <p className="font-semibold text-white">{title}</p>
        <p className="mt-0.5 text-sm text-slate-400">{desc}</p>
      </div>
    </button>
  );
}
