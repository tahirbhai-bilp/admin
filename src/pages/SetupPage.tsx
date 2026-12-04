import { useState } from 'react';
import { KeyRound, Loader2, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/lib/authStore';

export default function SetupPage() {
  const { completeSetup, busy, error } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const gmailOk = /^[a-z0-9](?:[a-z0-9._%+-]*[a-z0-9])?@gmail\.com$/i.test(email.trim());
    if (!gmailOk) {
      setLocalError('Enter a valid Gmail address.');
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setLocalError('Password must be at least 8 characters and include a letter and a number.');
      return;
    }
    if (password !== confirm) {
      setLocalError('Passwords do not match.');
      return;
    }
    await completeSetup(email.trim(), password);
  };

  const shown = localError ?? error;

  return (
    <AuthShell
      title="Master Admin Setup"
      subtitle="One-time initialization. This screen will never appear again after setup."
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="su-email">Master Admin Gmail</label>
          <input
            id="su-email"
            type="email"
            autoComplete="username"
            className="input"
            placeholder="you@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="su-pass">Password</label>
          <PasswordInput
            id="su-pass"
            value={password}
            onChange={setPassword}
            show={showPw}
            onToggle={() => setShowPw((v) => !v)}
            autoComplete="new-password"
          />
        </div>
        <div>
          <label className="label" htmlFor="su-confirm">Confirm Password</label>
          <PasswordInput
            id="su-confirm"
            value={confirm}
            onChange={setConfirm}
            show={showPw}
            onToggle={() => setShowPw((v) => !v)}
            autoComplete="new-password"
          />
        </div>
        {shown && <p className="rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2 text-sm text-red-300">{shown}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full py-3">
          {busy ? <Loader2 className="animate-spin" size={18} /> : <ShieldCheck size={18} />}
          {busy ? 'Creating master admin…' : 'Create Master Admin'}
        </button>
        <p className="text-center text-xs leading-relaxed text-slate-500">
          Your password is verified by Firebase Authentication and is never stored in the database.
        </p>
      </form>
    </AuthShell>
  );
}

export function PasswordInput({
  id,
  value,
  onChange,
  show,
  onToggle,
  autoComplete,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  onToggle: () => void;
  autoComplete?: string;
}) {
  return (
    <div className="relative">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        className="input pr-11"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        required
        minLength={6}
      />
      <button
        type="button"
        onClick={onToggle}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-500 hover:text-slate-300"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-night-950 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-mint-500/10 border border-mint-500/30">
            <KeyRound className="text-mint-400" size={26} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Admin Dashboard</h1>
          <p className="text-sm font-medium text-mint-400">By Ch.Tahir</p>
        </div>
        <div className="card p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <p className="mt-1 mb-6 text-sm leading-relaxed text-slate-400">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
