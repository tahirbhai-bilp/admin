import { useState } from 'react';
import { KeyRound, Loader2, LogIn } from 'lucide-react';
import { useAuth } from '@/lib/authStore';
import { AuthShell, PasswordInput } from './SetupPage';

export default function LoginPage() {
  const { login, busy, error } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await login(email.trim(), password);
  };

  return (
    <AuthShell
      title="Administrator Sign In"
      subtitle="Master Admins and Normal Admins sign in here. Your role is loaded from the secure admin registry after authentication."
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="li-email">Gmail Address</label>
          <input
            id="li-email"
            type="email"
            autoComplete="username"
            className="input"
            placeholder="admin@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="li-pass">Password</label>
          <PasswordInput
            id="li-pass"
            value={password}
            onChange={setPassword}
            show={showPw}
            onToggle={() => setShowPw((v) => !v)}
            autoComplete="current-password"
          />
        </div>
        {error && (
          <p className="rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="btn-primary w-full py-3">
          {busy ? <Loader2 className="animate-spin" size={18} /> : <LogIn size={18} />}
          {busy ? 'Signing in…' : 'Sign In'}
        </button>
      </form>
      <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-night-800 border border-night-600 p-3.5">
        <KeyRound size={16} className="mt-0.5 shrink-0 text-slate-500" />
        <p className="text-xs leading-relaxed text-slate-500">
          Access is invite-only. There is no public registration — a Master Admin must authorize your account.
        </p>
      </div>
    </AuthShell>
  );
}
