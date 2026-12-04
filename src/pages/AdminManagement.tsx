import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  getDocs,
  orderBy,
  query,
  doc,
  setDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword,
} from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { useAuth } from '@/lib/authStore';
import { Card, Modal, PrimaryButton, Spinner, EmptyState } from '@/components/ui';
import { toast } from '@/lib/toast';
import type { AdminProfile } from '@/lib/types';
import { ShieldCheck, ShieldOff, UserPlus, Loader2 } from 'lucide-react';

export default function AdminManagement() {
  const me = useAuth((s) => s.profile)!;
  const [admins, setAdmins] = useState<AdminProfile[] | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);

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
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const emailClean = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailClean)) throw new Error('Enter a valid email address.');
      if (password.length < 8) throw new Error('Password must be at least 8 characters.');

      // Creating the account signs this browser session in as the new user;
      // capture the current session first so we can restore it after.
      const currentUser = auth.currentUser;
      const cred = await createUserWithEmailAndPassword(auth, emailClean, password);
      const newUid = cred.user.uid;
      await setDoc(doc(db, 'admins', newUid), {
        email: emailClean,
        role: 'admin',
        active: true,
        createdAt: serverTimestamp(),
      });
      // Restore the master admin session. If Firebase dropped the original
      // session, the master admin signs in again on next load.
      if (currentUser && currentUser.uid !== newUid) {
        // Session restore is not possible without the password; force re-login.
        await auth.signOut();
        toast('info', 'Admin created. Please sign in again with your master account.');
        window.location.reload();
        return;
      }
      toast('success', `Admin ${emailClean} created.`);
      setAddOpen(false);
      setEmail('');
      setPassword('');
      await load();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not create admin.');
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (a: AdminProfile) => {
    setToggling(a.uid);
    try {
      await updateDoc(doc(db, 'admins', a.uid), { active: !a.active });
      toast('success', a.active ? 'Admin disabled.' : 'Admin enabled.');
      await load();
    } catch {
      toast('error', 'Could not update admin. Check Firestore rules.');
    } finally {
      setToggling(null);
    }
  };

  if (admins === null) return <Spinner label="Loading administrators…" />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-white sm:text-2xl">Admin Management</h1>
          <p className="text-sm text-slate-400">All registered administrators and their access.</p>
        </div>
        <button className="btn-primary" onClick={() => setAddOpen(true)}>
          <UserPlus size={16} />
          Add Normal Admin
        </button>
      </div>

      {admins.length === 0 ? (
        <EmptyState icon={<UserPlus size={22} />} title="No administrators yet" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-night-600">
          <div className="overflow-x-auto scroll-slim">
            <table className="w-full min-w-[680px]">
              <thead className="bg-night-800/60">
                <tr>
                  <th className="th">Gmail</th>
                  <th className="th">Role</th>
                  <th className="th">Status</th>
                  <th className="th">Created</th>
                  <th className="th text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-night-600/60">
                {admins.map((a) => (
                  <tr key={a.uid} className="transition-colors hover:bg-night-800/50">
                    <td className="td break-all">
                      {a.email}
                      {a.uid === me.uid && <span className="ml-2 text-xs text-mint-400">(you)</span>}
                    </td>
                    <td className="td">
                      <span className={a.role === 'master' ? 'badge bg-mint-500/10 text-mint-300 border border-mint-500/30' : 'badge bg-slate-500/10 text-slate-300 border border-slate-500/30'}>
                        {a.role === 'master' ? 'Master Admin' : 'Normal Admin'}
                      </span>
                    </td>
                    <td className="td">
                      <span className={a.active ? 'badge-used' : 'badge bg-red-500/10 text-red-300 border border-red-500/30'}>
                        {a.active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="td whitespace-nowrap text-xs">
                      {a.createdAt ? new Date(a.createdAt.seconds * 1000).toLocaleDateString() : '—'}
                    </td>
                    <td className="td text-right">
                      {a.role !== 'master' && (
                        <button
                          onClick={() => toggleActive(a)}
                          disabled={toggling === a.uid}
                          className="btn-ghost px-3 py-1.5 text-xs"
                        >
                          {toggling === a.uid ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : a.active ? (
                            <ShieldOff size={14} />
                          ) : (
                            <ShieldCheck size={14} />
                          )}
                          {a.active ? 'Disable' : 'Enable'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={addOpen} title="Add Normal Admin" onClose={() => setAddOpen(false)}>
        <form onSubmit={addAdmin} className="space-y-4">
          <div>
            <label className="label" htmlFor="am-email">Gmail Address</label>
            <input
              id="am-email"
              type="email"
              className="input"
              placeholder="new.admin@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="am-pass">Temporary Password</label>
            <input
              id="am-pass"
              type="text"
              className="input font-mono"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Creating the account signs you out of this session as a Firebase security measure.
              You will sign back in with your master credentials right after.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={() => setAddOpen(false)}>Cancel</button>
            <PrimaryButton type="submit" loading={busy}>Create Admin</PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
