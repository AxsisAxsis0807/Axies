import { describe, it, expect, vi } from 'vitest';
import { STORAGE_WRITE_LOCK, withStorageWriteLock } from './writeLock';

async function usingLocks(locks: unknown, action: () => Promise<void>) {
  const previous = Object.getOwnPropertyDescriptor(navigator, 'locks');
  Object.defineProperty(navigator, 'locks', { configurable: true, value: locks });
  try { await action(); }
  finally {
    if (previous) Object.defineProperty(navigator, 'locks', previous);
    else Reflect.deleteProperty(navigator, 'locks');
  }
}

describe('storage write lock', () => {
  it('requests a shared origin lock with exclusive mode', async () => {
    const request = vi.fn(async (_name: string, _options: unknown, callback: () => boolean) => callback());
    await usingLocks({ request }, async () => {
      expect(await withStorageWriteLock(() => true, false)).toBe(true);
      expect(request).toHaveBeenCalledWith(STORAGE_WRITE_LOCK, expect.objectContaining({ mode: 'exclusive' }), expect.any(Function));
    });
  });
  it('retains the optimistic path if locks are unavailable', async () => {
    await usingLocks(undefined, async () => {
      expect(await withStorageWriteLock(() => 'written', 'failed')).toBe('written');
    });
  });
  it('does not execute an unlocked retry if lock acquisition fails', async () => {
    await usingLocks({ request: async () => { throw new Error('denied'); } }, async () => {
      const write = vi.fn(() => true);
      expect(await withStorageWriteLock(write, false)).toBe(false);
      expect(write).not.toHaveBeenCalled();
    });
  });
});
