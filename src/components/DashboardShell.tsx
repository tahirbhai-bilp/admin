import { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard, KeyRound, Layers, List, Users, FolderKanban, Settings as SettingsIcon,
  LogOut, Menu, X, ChevronDown, ShieldCheck, User, Smartphone,
} from 'lucide-react';
import { useAuth } from '@/lib/authStore';
import type { Page } from '@/lib/types';

const NAV: { page: Page; label: string; icon: React.ReactNode; masterOnly?: boolean }[] = [
  { page: 'overview', label: 'Overview', icon: <LayoutDashboard size={18} /> },
  { page: 'generate', label: 'Generate Secret', icon: <KeyRound size={18} /> },
  { page: 'bulk', label: 'Bulk Generate', icon: <Layers size={18} /> },
  { page: 'secrets', label: 'All Secrets', icon: <List size={18} /> },
  { page: 'admins', label: 'Admin Management', icon: <Users size={18} />, masterOnly: true },
  { page: 'dashboards', label: 'Admin Dashboards', icon: <FolderKanban size={18} />, masterOnly: true },
  { page: 'settings', label: 'Settings', icon: <SettingsIcon size={18} /> },
];

export default function DashboardShell({
  page,
  onNavigate,
  children,
}: {
  page: Page;
  onNavigate: (p: Page) => void;
  children: React.ReactNode;
}) {
  const profile = useAuth((s) => s.profile)!;
  const logout = useAuth((s) => s.logout);
  const isMaster = profile.role === 'master';
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const nav = NAV.filter((n) => !n.masterOnly || isMaster);

  const sidebar = (
    <nav className="flex h-full flex-col gap-1 p-3">
      <div className="mb-4 flex items-center gap-2.5 px-2 pt-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint-500/10 border border-mint-500/30">
          <ShieldCheck size={18} className="text-mint-400" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-white">Admin Dashboard</p>
          <p className="text-xs font-medium text-mint-400">By Ch.Tahir</p>
        </div>
      </div>
      {nav.map((n) => (
        <button
          key={n.page}
          onClick={() => {
            onNavigate(n.page);
            setSidebarOpen(false);
          }}
          className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
            page === n.page
              ? 'bg-mint-500/10 text-mint-300 border border-mint-500/25'
              : 'text-slate-400 border border-transparent hover:bg-night-700/60 hover:text-slate-200'
          }`}
        >
          {n.icon}
          {n.label}
        </button>
      ))}
      <div className="mt-auto pt-3">
        <button
          onClick={() => logout()}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-300"
        >
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-night-950">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-night-600/70 bg-night-900/80 backdrop-blur lg:block">
        {sidebar}
      </aside>

      {/* Mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-night-900 border-r border-night-600 shadow-card">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-2 text-slate-400 hover:bg-night-700 hover:text-white"
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        {/* Header */}
        <header className="sticky top-0 z-20 border-b border-night-600/70 bg-night-900/85 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg p-2 text-slate-300 hover:bg-night-700 lg:hidden"
                aria-label="Open menu"
              >
                <Menu size={20} />
              </button>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white sm:text-base">
                  Admin Dashboard By Ch.Tahir
                </p>
                <p className="truncate text-xs text-slate-400">
                  Logged in as: <span className="text-slate-300">{profile.email}</span>
                </p>
              </div>
            </div>
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-xl border border-night-500 bg-night-800 px-3 py-2 text-sm text-slate-300 transition-colors hover:border-mint-500/40"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-mint-500/15 text-xs font-bold text-mint-300">
                  {profile.email.charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:inline">{profile.role === 'master' ? 'Master Admin' : 'Normal Admin'}</span>
                <ChevronDown size={14} className="text-slate-500" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-night-500 bg-night-800 shadow-card">
                  <div className="border-b border-night-600 px-4 py-3">
                    <p className="flex items-center gap-2 break-all text-sm font-medium text-slate-200">
                      <User size={14} className="shrink-0 text-slate-500" />
                      {profile.email}
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                      <ShieldCheck size={12} className="text-mint-400" />
                      {profile.role === 'master' ? 'Master Admin' : 'Normal Admin'}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                    }}
                    className="flex w-full items-center gap-2 px-4 py-3 text-sm text-red-300 transition-colors hover:bg-red-500/10"
                  >
                    <LogOut size={15} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>

        <footer className="border-t border-night-600/50 px-4 py-4 text-center text-xs text-slate-600 sm:px-6">
          <span className="inline-flex items-center gap-1.5">
            <Smartphone size={12} />
            Admin Dashboard By Ch.Tahir
          </span>
        </footer>
      </div>
    </div>
  );
}
