import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchStats, countUnused } from '@/lib/secrets';
import type { Stats } from '@/lib/types';

/**
 * Stats with in-memory cache. Re-fetches only when the identity or refreshKey
 * changes, plus a slow periodic refresh for redemption updates (60s).
 */
const statsCache = new Map<string, Stats>();

export function useStats(ownerUid: string | null, refreshKey: number, intervalMs = 60000) {
  const key = ownerUid ?? '__all__';
  const [stats, setStats] = useState<Stats | null>(() => statsCache.get(key) ?? null);
  const [loading, setLoading] = useState(!statsCache.has(key));
  const lastKey = useRef<string>('');

  const load = useCallback(async () => {
    try {
      const s = await fetchStats(ownerUid);
      statsCache.set(key, s);
      setStats(s);
    } finally {
      setLoading(false);
    }
  }, [ownerUid, key]);

  useEffect(() => {
    if (lastKey.current !== key + refreshKey) {
      lastKey.current = key + refreshKey;
      setLoading(!statsCache.has(key));
      load();
    }
  }, [key, refreshKey, load]);

  useEffect(() => {
    const t = window.setInterval(load, intervalMs);
    return () => window.clearInterval(t);
  }, [load, intervalMs]);

  return { stats, loading, reload: load };
}

/** For normal admins: whether they still have unused secrets blocking generation. */
export function useGenerationLock(ownerUid: string | null, refreshKey: number) {
  const [unused, setUnused] = useState<number | null>(null);
  useEffect(() => {
    if (!ownerUid) return;
    let cancelled = false;
    countUnused(ownerUid)
      .then((n) => {
        if (!cancelled) setUnused(n);
      })
      .catch(() => {
        if (!cancelled) setUnused(null);
      });
    return () => {
      cancelled = true;
    };
  }, [ownerUid, refreshKey]);
  return unused; // null = unknown, 0 = allowed, >0 = blocked
}
