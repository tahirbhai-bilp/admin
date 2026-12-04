import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/authStore';
import { ToastHost } from '@/components/ToastHost';
import DashboardShell from '@/components/DashboardShell';
import SetupPage from '@/pages/SetupPage';
import LoginPage from '@/pages/LoginPage';
import OverviewPage from '@/pages/OverviewPage';
import GeneratePage from '@/pages/GeneratePage';
import BulkPage from '@/pages/BulkPage';
import SecretsTable from '@/pages/SecretsTable';
import AdminManagement from '@/pages/AdminManagement';
import AdminDashboards from '@/pages/AdminDashboards';
import SettingsPage from '@/pages/SettingsPage';
import { Spinner } from '@/components/ui';
import type { Page } from '@/lib/types';

export default function App() {
  const phase = useAuth((s) => s.phase);
  const booting = useAuth((s) => s.booting);
  const bootstrap = useAuth((s) => s.bootstrap);
  const [page, setPage] = useState<Page>('overview');
  const [dashboardUid, setDashboardUid] = useState<string | null>(null);

  useEffect(() => {
    const unsub = bootstrap();
    return unsub;
  }, [bootstrap]);

  useEffect(() => {
    setPage('overview');
    setDashboardUid(null);
  }, [phase]);

  if (booting || phase === 'boot') {
    return (
      <>
        <div className="flex min-h-screen items-center justify-center">
          <Spinner label="Connecting…" />
        </div>
        <ToastHost />
      </>
    );
  }

  let content: React.ReactNode;
  if (phase === 'setup') content = <SetupPage />;
  else if (phase === 'login') content = <LoginPage />;
  else
    content = (
      <DashboardShell page={page} onNavigate={setPage}>
        {page === 'overview' && <OverviewPage onNavigate={setPage} />}
        {page === 'generate' && <GeneratePage />}
        {page === 'bulk' && <BulkPage />}
        {page === 'secrets' && <SecretsTable ownerUid={dashboardUid} />}
        {page === 'admins' && <AdminManagement />}
        {page === 'dashboards' && (
          <AdminDashboards
            onFilterSecrets={(uid) => {
              setDashboardUid(uid);
              setPage('secrets');
            }}
          />
        )}
        {page === 'settings' && <SettingsPage />}
      </DashboardShell>
    );

  return (
    <>
      {content}
      <ToastHost />
    </>
  );
}
