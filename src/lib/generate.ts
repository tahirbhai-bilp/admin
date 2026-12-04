import {
  doc,
  setDoc,
  getDoc,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { generateCode, sha256Hex, codeIsValid } from '@/lib/crypto';
import type { BulkProgress, GeneratedCode } from '@/lib/types';

const BATCH_CHUNK = 450;

export async function generateSingle(ownerUid: string): Promise<GeneratedCode> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateCode();
    const hash = await sha256Hex(code);
    const ref = doc(db, 'secrets', hash);
    const existing = await getDoc(ref);
    if (existing.exists()) continue;
    await setDoc(ref, {
      used: false,
      createdAt: Timestamp.now(),
      createdByUid: ownerUid,
    });
    return { code, hash, saved: true };
  }
  return { code: '', hash: '', saved: false, error: 'Could not generate a unique code after 5 attempts.' };
}

export async function generateBulk(
  ownerUid: string,
  quantity: number,
  onProgress?: (p: BulkProgress) => void
): Promise<GeneratedCode[]> {
  const results: GeneratedCode[] = [];
  const seen = new Set<string>();
  onProgress?.({ total: quantity, saved: 0, failed: 0, phase: 'hashing' });

  for (let i = 0; i < quantity; i++) {
    let ok = false;
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateCode();
      const hash = await sha256Hex(code);
      if (seen.has(hash)) continue;
      seen.add(hash);
      results.push({ code, hash, saved: false });
      ok = true;
      break;
    }
    if (!ok) results.push({ code: '', hash: '', saved: false, error: 'Unique generation failed.' });
    if (i % 200 === 0) onProgress?.({ total: quantity, saved: 0, failed: 0, phase: 'hashing' });
  }

  const valid = results.filter((r) => r.hash);
  const chunks: GeneratedCode[][] = [];
  for (let i = 0; i < valid.length; i += BATCH_CHUNK) {
    chunks.push(valid.slice(i, i + BATCH_CHUNK));
  }

  const batchId = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  let saved = 0;
  let failed = 0;

  for (const chunk of chunks) {
    const batch = writeBatch(db);
    const chunkHashes: string[] = [];
    for (const item of chunk) {
      batch.set(doc(db, 'secrets', item.hash), {
        used: false,
        createdAt: Timestamp.now(),
        createdByUid: ownerUid,
        batchId,
      });
      chunkHashes.push(item.hash);
    }
    try {
      await batch.commit();
      for (const item of chunk) item.saved = true;
      saved += chunk.length;
    } catch {
      // Retry the chunk once with individual writes to isolate failures.
      for (const item of chunk) {
        try {
          await setDoc(doc(db, 'secrets', item.hash), {
            used: false,
            createdAt: Timestamp.now(),
            createdByUid: ownerUid,
            batchId,
          });
          item.saved = true;
          saved++;
        } catch {
          item.error = 'Write failed — code not saved.';
          failed++;
        }
      }
    }
    onProgress?.({ total: quantity, saved, failed, phase: 'writing' });
  }

  onProgress?.({ total: quantity, saved, failed, phase: 'done' });
  return results;
}

export { codeIsValid };
