import { useAuth } from '@/lib/authStore';
import { Card, SectionTitle } from '@/components/ui';
import { BadgeCheck, Database, ShieldCheck, LogOut } from 'lucide-react';

export default function SettingsPage() {
  const profile = useAuth((s) => s.profile)!;
  const logout = useAuth((s) => s.logout);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-xl font-bold text-white sm:text-2xl">Settings</h1>

      <Card>
        <SectionTitle hint="Your administrator identity and permissions.">Account</SectionTitle>
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-night-600 bg-night-800 px-4 py-3">
            <span className="text-slate-400">Email</span>
            <span className="break-all font-medium text-slate-200">{profile.email}</span>
          </div>
          <div className="flex items-center justify-between gap-4 rounded-xl border border-night-600 bg-night-800 px-4 py-3">
            <span className="text-slate-400">Role</span>
            <span className="flex items-center gap-1.5 font-medium text-slate-200">
              <BadgeCheck size={15} className="text-mint-400" />
              {profile.role === 'master' ? 'Master Admin' : 'Normal Admin'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 rounded-xl border border-night-600 bg-night-800 px-4 py-3">
            <span className="text-slate-400">Status</span>
            <span className="font-medium text-mint-300">Active</span>
          </div>
        </div>
      </Card>

      <Card>
        <SectionTitle hint="How this dashboard protects your data.">Security</SectionTitle>
        <div className="space-y-3">
          <Note icon={<ShieldCheck size={16} className="text-mint-400" />} text="Passwords are handled exclusively by Firebase Authentication — never stored in the database." />
          <Note icon={<Database size={16} className="text-mint-400" />} text="Secret codes are hashed with SHA-256 in your browser before storage. Plaintext codes are never saved and cannot be recovered." />
          <Note icon={<ShieldCheck size={16} className="text-mint-400" />} text="Roles are enforced by Firestore Security Rules on every read and write — never by the interface alone." />
        </div>
      </Card>

      <Card>
        <SectionTitle hint="End this session on all dashboards.">Session</SectionTitle>
        <button onClick={() => logout()} className="btn-danger w-full sm:w-auto">
          <LogOut size={16} />
          Sign Out
        </button>
      </Card>
    </div>
  );
}

function Note({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-night-600 bg-night-800 px-4 py-3">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <p className="text-sm leading-relaxed text-slate-300">{text}</p>
    </div>
  );
}
