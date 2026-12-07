/** All cooperative writers must enter the same origin-scoped critical section.
 * Prefer Web Locks; use an IndexedDB read-write transaction on older browsers.
 * If coordination is unavailable, refuse the write rather than race another tab.
 */
export const STORAGE_WRITE_LOCK = 'axies.state.write.v1';
export const STORAGE_LOCK_DB = 'axies-write-coordination';
const STORE = 'exclusive';
const LOCK_TIMEOUT_MS = 3000;

function withIndexedDbLock<T>(operation: () => T, failure: T): Promise<T> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(failure);
  return new Promise<T>(resolve => {
    let done = false;
    let db: IDBDatabase | undefined;
    let transaction: IDBTransaction | undefined;
    let ran = false;
    let value = failure;
    const finish = (result: T) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      db?.close();
      resolve(result);
    };
    const timer = setTimeout(() => {
      try { transaction?.abort(); } catch { /* already complete */ }
      finish(ran ? value : failure);
    }, LOCK_TIMEOUT_MS);
    try {
      const request = indexedDB.open(STORAGE_LOCK_DB, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
      };
      request.onerror = () => finish(failure);
      request.onblocked = () => finish(failure);
      request.onsuccess = () => {
        db = request.result;
        if (done) { db.close(); return; }
        db.onversionchange = () => db?.close();
        try {
          // A readwrite transaction is exclusive over this store even though the
          // sentinel operation is a read. Perform only synchronous storage I/O.
          transaction = db.transaction(STORE, 'readwrite');
          transaction.oncomplete = () => finish(ran ? value : failure);
          transaction.onabort = () => finish(ran ? value : failure);
          const sentinel = transaction.objectStore(STORE).get('lock');
          sentinel.onsuccess = () => {
            if (done) return;
            try { value = operation(); ran = true; }
            catch { try { transaction?.abort(); } catch { /* already complete */ } finish(failure); }
          };
        } catch { finish(failure); }
      };
    } catch { finish(failure); }
  });
}

export async function withStorageWriteLock<T>(operation: () => T, failure: T): Promise<T> {
  try {
    if (typeof navigator === 'undefined' || !navigator.locks?.request) {
      return await withIndexedDbLock(operation, failure);
    }
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), LOCK_TIMEOUT_MS);
    try {
      return await navigator.locks.request(STORAGE_WRITE_LOCK, { mode: 'exclusive', signal: abort.signal }, operation);
    } finally { clearTimeout(timeout); }
  } catch { return failure; }
}
