/** Serialize cooperative AXIES writers across same-origin tabs when Web Locks is available.
 * On older browsers the existing expected-raw conflict check remains the fallback,
 * not an atomic cross-tab guarantee. Do not retry a failed lock as an unlocked write.
 */
export const STORAGE_WRITE_LOCK = 'axies.state.write.v1';

export async function withStorageWriteLock<T>(operation: () => T, failure: T): Promise<T> {
  try {
    if (typeof navigator === 'undefined' || !navigator.locks?.request) return operation();
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 3000);
    try {
      return await navigator.locks.request(STORAGE_WRITE_LOCK, { mode: 'exclusive', signal: abort.signal }, operation);
    } finally { clearTimeout(timeout); }
  } catch { return failure; }
}
