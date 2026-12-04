import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, Trash2, Pencil, Loader2 } from 'lucide-react';
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/authStore';
import { useSecretsPage, applyLocalFilter } from '@/hooks/useSecretsPage';
import { useStats } from '@/hooks/useStats';
import { shortHash } from '@/lib/crypto';
import { Card, CopyButton, Modal, Spinner, EmptyState, PrimaryButton } from '@/components/ui';
import FilterBar from '@/components/FilterBar';
import { toast } from '@/lib/toast';
import type { SecretFilters, SecretRecord } from '@/lib/types';

function fmt(ts: { seconds: number } | null | undefined): string {
  if (!ts) return '—';
  return new Date(ts.seconds * 1000).toLocaleString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

const DEFAULT_FILTERS: SecretFilters = { status: 'all', dateRange: 'all', search: '' };

export default function SecretsTable({ ownerUid }: { ownerUid: string | null }) {
  const profile = useAuth((s) => s.profile)!;
  const isMaster = profile.role === 'master';
  const [filters, setFilters] = useState<SecretFilters>(DEFAULT_FILTERS);
  const [refreshKey, setRefreshKey] = useState(0);
  const [detail, setDetail] = useState<SecretRecord | null>(null);
  const [editing, setEditing] = useState<SecretRecord | null>(null);
  const [editUsed, setEditUsed] = useState(false);
  const [deleting, setDeleting] = useState<SecretRecord | null>(null);
  const [busy, setBusy] = useState(false);

  const page = useSecretsPage(ownerUid, filters, refreshKey);
  const { stats } = useStats(ownerUid, refreshKey);
  const visible = useMemo(
    () => applyLocalFilter(page.rows, filters.search),
    [page.rows, filters.search]
  );

  const markRefresh = () => setRefreshKey((k) => k + 1);

  const saveEdit = async () => {
    if (!editing) return;
    setBusy(true);
    try {
      const patch: {
        used: boolean;
        usedAt: Date | null;
      } = { used: editUsed, usedAt: editUsed ? (!editing.used ? new Date() : null) : null };
      await updateDoc(doc(db, 'secrets', editing.id), patch);
      toast('success', 'Record updated.');
      setEditing(null);
      markRefresh();
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Update failed. Check Firestore rules.');
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'secrets', deleting.id));
      toast('success', 'Record deleted.');
      setDeleting(null);
      markRefresh();
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Delete failed. Check Firestore rules.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-0 sm:p-0">
      <div className="p-5 sm:p-6 sm:pb-4">
        <h2 className="text-base font-semibold text-white sm:text-lg">
          {isMaster ? 'All Secrets' : 'My Secrets'}
        </h2>
        <p className="mt-0.5 text-sm text-slate-400">
          {stats ? `${stats.total.toLocaleString()} total · ${stats.used.toLocaleString()} used · ${stats.unused.toLocaleString()} unused` : 'Loading totals…'}
        </p>
        <div className="mt-4">
          <FilterBar filters={filters} onChange={setFilters} />
        </div>
      </div>

      {page.error ? (
        <div className="px-5 pb-6 sm:px-6">
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {page.error}
          </div>
        </div>
      ) : page.loading ? (
        <Spinner label="Loading records…" />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<Eye size={22} />}
          title="No secrets match"
          hint="Adjust the filters or generate new secrets."
        />
      ) : (
        <div className="overflow-x-auto scroll-slim border-t border-night-600">
          <table className="w-full min-w-[720px]">
            <thead className="bg-night-800/60">
              <tr>
                <th className="th">Secret Hash</th>
                <th className="th">Created</th>
                <th className="th">Status</th>
                <th className="th">Used Date</th>
                {isMaster && <th className="th">Creator UID</th>}
                <th className="th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-night-600/60">
              {visible.map((r) => (
                <tr key={r.id} className="transition-colors hover:bg-night-800/50">
                  <td className="td font-mono text-xs text-slate-400">{shortHash(r.id)}</td>
                  <td className="td whitespace-nowrap text-xs">{fmt(r.createdAt)}</td>
                  <td className="td">
                    <span className={r.used ? 'badge-used' : 'badge-unused'}>
                      {r.used ? 'Used' : 'Unused'}
                    </span>
                  </td>
                  <td className="td whitespace-nowrap text-xs">{fmt(r.usedAt)}</td>
                  {isMaster && (
                    <td className="td font-mono text-[11px] text-slate-500">
                      {r.createdByUid ? r.createdByUid.slice(0, 12) + '…' : 'legacy'}
                    </td>
                  )}
                  <td className="td">
                    <div className="flex items-center justify-end gap-0.5">
                      <button
                        onClick={() => setDetail(r)}
                        className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-night-600 hover:text-white"
                        title="View details"
                        aria-label="View details"
                      >
                        <Eye size={15} />
                      </button>
                      {isMaster && (
                        <>
                          <button
                            onClick={() => {
                              setEditing(r);
                              setEditUsed(r.used);
                            }}
                            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-night-600 hover:text-sky-300"
                            title="Edit status"
                            aria-label="Edit status"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => setDeleting(r)}
                            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-night-600 hover:text-red-400"
                            title="Delete"
                            aria-label="Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-night-600 px-5 py-3.5 sm:px-6">
        <p className="text-xs text-slate-500">
          Page {page.page} · {page.rows.length} record{page.rows.length === 1 ? '' : 's'}
          {filters.search && ' (filtered locally)'}
        </p>
        <div className="flex gap-2">
          <button onClick={page.loadPrev} disabled={!page.hasPrev || page.loading} className="btn-ghost px-3 py-2">
            <ChevronLeft size={16} />
            <span className="hidden sm:inline">Prev</span>
          </button>
          <button
            onClick={page.loadNext}
            disabled={page.loading || page.rows.length < page.pageSize}
            className="btn-ghost px-3 py-2"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Detail modal */}
      <Modal open={!!detail} title="Secret Record" onClose={() => setDetail(null)}>
        {detail && (
          <div className="space-y-4">
            <div>
              <p className="label">Full SHA-256 Hash (document ID)</p>
              <div className="flex items-start gap-2">
                <p className="flex-1 break-all rounded-lg bg-night-800 px-3 py-2.5 font-mono text-xs leading-relaxed text-slate-300">
                  {detail.id}
                </p>
                <CopyButton value={detail.id} iconOnly className="border border-night-500 rounded-xl" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="label">Status</p>
                <span className={detail.used ? 'badge-used' : 'badge-unused'}>
                  {detail.used ? 'Used' : 'Unused'}
                </span>
              </div>
              <div>
                <p className="label">Created</p>
                <p className="text-slate-300">{fmt(detail.createdAt)}</p>
              </div>
              <div>
                <p className="label">Used At</p>
                <p className="text-slate-300">{fmt(detail.usedAt)}</p>
              </div>
              <div>
                <p className="label">Creator UID</p>
                <p className="break-all font-mono text-xs text-slate-400">
                  {detail.createdByUid ?? 'legacy (unassigned)'}
                </p>
              </div>
            </div>
            <p className="rounded-lg bg-night-800 border border-night-600 p-3 text-xs leading-relaxed text-slate-500">
              The original plaintext code is never stored anywhere, so it cannot be recovered from
              this hash. To replace a code, generate a new secret and delete this record.
            </p>
          </div>
        )}
      </Modal>

      {/* Edit modal (master only) */}
      <Modal
        open={!!editing}
        title="Edit Record"
        onClose={() => setEditing(null)}
        footer={
          <div className="flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
            <PrimaryButton onClick={saveEdit} loading={busy}>Save Changes</PrimaryButton>
          </div>
        }
      >
        {editing && (
          <div className="space-y-4">
            <p className="break-all rounded-lg bg-night-800 px-3 py-2 font-mono text-xs text-slate-400">
              {editing.id}
            </p>
            <label className="flex items-center justify-between rounded-xl border border-night-500 bg-night-800 px-4 py-3">
              <span className="text-sm font-medium text-slate-200">Mark as used</span>
              <input
                type="checkbox"
                checked={editUsed}
                onChange={(e) => setEditUsed(e.target.checked)}
                className="h-5 w-5 accent-mint-500"
              />
            </label>
            <p className="text-xs leading-relaxed text-slate-500">
              The plaintext code cannot be changed — only its usage status can be edited here.
            </p>
          </div>
        )}
      </Modal>

      {/* Delete confirmation */}
      <Modal
        open={!!deleting}
        title="Delete Secret Record"
        onClose={() => setDeleting(null)}
        footer={
          <div className="flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setDeleting(null)}>Cancel</button>
            <button className="btn-danger" onClick={confirmDelete} disabled={busy}>
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
              Delete Permanently
            </button>
          </div>
        }
      >
        <p className="text-sm leading-relaxed text-slate-300">
          This permanently removes the hashed secret from the database. The action cannot be undone.
        </p>
      </Modal>
    </Card>
  );
}
