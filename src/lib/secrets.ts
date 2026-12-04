import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  getCountFromServer,
  FirestoreError,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Stats } from '@/lib/types';

export const secretsCol = collection(db, 'secrets');

export function ownerField(uid: string) {
  return 'createdByUid';
}

/** Build the Firestore query that both stats and rows use. */
export function secretConstraints(ownerUid: string | null) {
  // null owner => master admin legacy view (all docs) — handled by caller.
  return ownerUid ? [where('createdByUid', '==', ownerUid)] : [];
}

export function hashPrefix(h: string): string {
  return h.slice(0, 10);
}

export async function fetchStats(ownerUid: string | null): Promise<Stats> {
  try {
    const base = ownerUid ? query(secretsCol, where('createdByUid', '==', ownerUid)) : query(secretsCol);
    const totalSnap = await getCountFromServer(base);
    const usedSnap = await getCountFromServer(
      ownerUid
        ? query(secretsCol, where('createdByUid', '==', ownerUid), where('used', '==', true))
        : query(secretsCol, where('used', '==', true))
    );
    const total = totalSnap.data().count;
    const used = usedSnap.data().count;
    return { total, used, unused: total - used };
  } catch (e) {
    if (e instanceof FirestoreError && e.code === 'failed-precondition') {
      // Index may be missing while rules deploy; fall back to counted fetch once.
      return await fallbackStats(ownerUid);
    }
    throw e;
  }
}

async function fallbackStats(ownerUid: string | null): Promise<Stats> {
  const base = ownerUid ? query(secretsCol, where('createdByUid', '==', ownerUid)) : query(secretsCol);
  const snap = await getDocs(base);
  let used = 0;
  snap.forEach((d) => {
    if (d.data().used === true) used++;
  });
  return { total: snap.size, used, unused: snap.size - used };
}

export async function countUnused(ownerUid: string): Promise<number> {
  const snap = await getCountFromServer(
    query(secretsCol, where('createdByUid', '==', ownerUid), where('used', '==', false))
  );
  return snap.data().count;
}

export async function getAdminDoc(uid: string) {
  const snap = await getDoc(doc(db, 'admins', uid));
  return snap.exists() ? (snap.data() as Record<string, unknown>) : null;
}
