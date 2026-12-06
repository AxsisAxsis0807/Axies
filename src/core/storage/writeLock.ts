/** One origin-wide lock for cooperating Axies writers; no network or paid service. */
export const STORAGE_WRITE_LOCK = 'axies-state-write-v1';

export async function withStorageWriteLock<T>(write: () => T, failure: T): Promise<T> {
  try {
    const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
    // Older/nonsecure contexts keep the existing optimistic snapshot checks.
    if (!locks || typeof locks.request !== 'function') return write();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      return await locks.request(STORAGE_WRITE_LOCK, { mode: 'exclusive', signal: controller.signal }, () => {
        clearTimeout(timer);
        return write();
      });
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Never retry an uncertain transaction outside its lock.
    return failure;
  }
}
