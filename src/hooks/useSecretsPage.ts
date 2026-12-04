import { useEffect, useMemo, useRef, useState } from 'react';
import {
  query,
  where,
  orderBy,
  limit,
  startAfter,
  endBefore,
  getDocs,
  documentId,
  DocumentSnapshot,
  QueryConstraint,
} from 'firebase/firestore';
import { secretsCol } from '@/lib/secrets';
import type { SecretFilters, SecretRecord } from '@/lib/types';

const PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 50;

export function buildConstraints(
  ownerUid: string | null,
  f: SecretFilters
): QueryConstraint[] {
  const c: QueryConstraint[] = [];
  if (ownerUid) c.push(where('createdByUid', '==', ownerUid));
  if (f.status === 'used') c.push(where('used', '==', true));
  if (f.status === 'unused') c.push(where('used', '==', false));
  if (f.dateRange === 'today') {
    const s = new Date(); s.setHours(0, 0, 0, 0);
    const e = new Date(); e.setHours(23, 59, 59, 999);
    c.push(where('createdAt', '>=', s), where('createdAt', '<=', e));
  } else if (f.dateRange === 'yesterday') {
    const s = new Date(); s.setDate(s.getDate() - 1); s.setHours(0, 0, 0, 0);
    const e = new Date(); e.setDate(e.getDate() - 1); e.setHours(23, 59, 59, 999);
    c.push(where('createdAt', '>=', s), where('createdAt', '<=', e));
  } else if (f.dateRange === '7d' || f.dateRange === '30d') {
    const days = f.dateRange === '7d' ? 7 : 30;
    const s = new Date(); s.setDate(s.getDate() - days + 1); s.setHours(0, 0, 0, 0);
    c.push(where('createdAt', '>=', s));
  } else if (f.dateRange === 'custom' && f.startDate && f.endDate) {
    const s = new Date(f.startDate + 'T00:00:00');
    const e = new Date(f.endDate + 'T23:59:59.999');
    if (!isNaN(s.getTime()) && !isNaN(e.getTime()) && s <= e) {
      c.push(where('createdAt', '>=', s), where('createdAt', '<=', e));
    }
  }
  c.push(orderBy('createdAt', 'desc'));
  return c;
}

export interface PagedResult {
  rows: SecretRecord[];
  loading: boolean;
  error: string | null;
  page: number;
  hasPrev: boolean;
  loadNext: () => void;
  loadPrev: () => void;
  refresh: () => void;
  pageSize: number;
}

export function useSecretsPage(
  ownerUid: string | null,
  filters: SecretFilters,
  refreshKey: number,
  pageSize: number = PAGE_SIZE
): PagedResult {
  const [rows, setRows] = useState<SecretRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cursorIdx, setCursorIdx] = useState(0);
  const snapshotsRef = useRef<DocumentSnapshot[][]>([[]]);
  const filterKey = useMemo(() => JSON.stringify(filters), [filters]);

  const constraints = useMemo(
    () => buildConstraints(ownerUid, filters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ownerUid, filterKey]
  );

  useEffect(() => {
    setCursorIdx(0);
    snapshotsRef.current = [[]];
  }, [constraints, refreshKey]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const before = snapshotsRef.current[cursorIdx - 1];
        const parts = [...constraints, limit(pageSize)];
        if (before && before.length) parts.push(startAfter(before[before.length - 1]));
        const snap = await getDocs(query(secretsCol, ...parts));
        if (cancelled) return;
        const docs = snap.docs;
        snapshotsRef.current[cursorIdx] = docs;
        setRows(
          docs.map((d) => {
            const v = d.data();
            return {
              id: d.id,
              used: v.used === true,
              createdAt: v.createdAt ?? null,
              usedAt: v.usedAt ?? null,
              createdByUid: v.createdByUid,
              batchId: v.batchId,
            };
          })
        );
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load records.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [constraints, cursorIdx, pageSize, refreshKey]);

  return {
    rows,
    loading,
    error,
    page: cursorIdx + 1,
    hasPrev: cursorIdx > 0,
    loadNext: () => setCursorIdx((i) => i + 1),
    loadPrev: () => setCursorIdx((i) => Math.max(0, i - 1)),
    refresh: () => setCursorIdx(0),
    pageSize,
  };
}

/** Local text search over the loaded page (hash search is exact — cheap). */
export function applyLocalFilter(rows: SecretRecord[], search: string): SecretRecord[] {
  const s = search.trim().toLowerCase();
  if (!s) return rows;
  return rows.filter(
    (r) =>
      r.id.toLowerCase().includes(s) ||
      (r.createdByUid ?? '').toLowerCase().includes(s)
  );
}

export { documentId };
