import { create } from 'zustand';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import type { AdminProfile } from '@/lib/types';

export type Phase = 'boot' | 'setup' | 'login' | 'app';

interface AuthState {
  phase: Phase;
  booting: boolean;
  profile: AdminProfile | null;
  error: string | null;
  busy: boolean;
  bootstrap: () => () => void;
  completeSetup: (email: string, password: string) => Promise<boolean>;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  setError: (e: string | null) => void;
}

async function loadProfile(uid: string): Promise<AdminProfile | null> {
  const snap = await getDoc(doc(db, 'admins', uid));
  if (!snap.exists()) return null;
  const d = snap.data() as Omit<AdminProfile, 'uid'>;
  return {
    uid,
    email: d.email ?? '',
    role: d.role === 'master' ? 'master' : 'admin',
    active: d.active !== false,
    createdAt: d.createdAt ?? null,
  };
}

/** Returns true when no admins exist yet and the Firebase user has none. */
async function needsSetup(): Promise<boolean> {
  try {
    const sys = await getDoc(doc(db, 'config', 'system'));
    const initialized = sys.exists() && (sys.data() as { initialized?: boolean }).initialized === true;
    if (initialized) return false;
  } catch {
    /* config doc unreadable before rules deploy — treat as not initialized */
  }
  try {
    const snap = await getDoc(doc(db, 'admins', auth.currentUser!.uid));
    return !snap.exists();
  } catch {
    return false;
  }
}

export const useAuth = create<AuthState>((set) => ({
  phase: 'boot',
  booting: true,
  profile: null,
  error: null,
  busy: false,
  setError: (e) => set({ error: e }),

  bootstrap: () =>
    onAuthStateChanged(auth, async (user) => {
      if (!user) {
        set({ booting: false, phase: 'setup' });
        const anySetup = await needsSetup();
        // Re-check: setup screen only if no master admin has ever been created.
        if (!anySetup) set({ phase: 'login' });
        else set({ phase: 'setup' });
        return;
      }
      const profile = await loadProfile(user.uid);
      if (profile && profile.active) {
        set({ profile, phase: 'app', booting: false });
      } else if (!profile && (await needsSetup())) {
        // First-run: the freshly created user becomes the master admin.
        await setDoc(doc(db, 'admins', user.uid), {
          email: user.email ?? '',
          role: 'master',
          active: true,
          createdAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'config', 'system'), { initialized: true }, { merge: true });
        const fresh = await loadProfile(user.uid);
        set({ profile: fresh, phase: 'app', booting: false });
      } else {
        await signOut(auth);
        set({
          booting: false,
          profile: null,
          phase: 'login',
          error: profile && !profile.active ? 'This admin account has been disabled.' : null,
        });
      }
    }),

  completeSetup: async (email, password) => {
    set({ busy: true, error: null });
    try {
      // Pre-create a throwaway session; onAuthStateChanged finalizes the
      // master admin profile when needsSetup() still returns true.
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: email.split('@')[0] });
      set({ busy: false });
      return true;
    } catch (e) {
      set({
        busy: false,
        error: e instanceof Error ? friendlyAuthError(e.message) : 'Setup failed.',
      });
      return false;
    }
  },

  login: async (email, password) => {
    set({ busy: true, error: null });
    try {
      await signInWithEmailAndPassword(auth, email, password);
      set({ busy: false });
      return true;
    } catch (e) {
      set({
        busy: false,
        error: e instanceof Error ? friendlyAuthError(e.message) : 'Sign in failed.',
      });
      return false;
    }
  },

  logout: async () => {
    await signOut(auth);
    set({ profile: null, phase: 'login', error: null });
  },
}));

function friendlyAuthError(message: string): string {
  if (message.includes('email-already-in-use'))
    return 'This email already has an account. Sign in instead.';
  if (message.includes('invalid-email')) return 'Enter a valid Gmail address.';
  if (message.includes('weak-password')) return 'Password is too weak. Use at least 6 characters.';
  if (message.includes('invalid-credential') || message.includes('wrong-password'))
    return 'Incorrect email or password.';
  if (message.includes('user-not-found')) return 'No admin account found for this email.';
  if (message.includes('too-many-requests'))
    return 'Too many attempts. Please wait and try again.';
  if (message.includes('network')) return 'Network error. Check your connection.';
  return message.replace('Firebase: ', '').replace(/\(auth.*\)\.?/, '').trim();
}
