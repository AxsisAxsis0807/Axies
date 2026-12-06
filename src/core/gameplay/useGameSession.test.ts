import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useGameSession } from './useGameSession';

describe('run completion gate', () => {
  it('rejects finish immediately after invalidation, even before re-render', () => {
    vi.useFakeTimers();
    try {
      const { result, unmount } = renderHook(() => useGameSession());
      act(() => result.current.start());
      act(() => vi.advanceTimersByTime(2100));
      expect(result.current.phase).toBe('playing');
      act(() => {
        window.dispatchEvent(new Event('blur'));
        expect(result.current.finish()).toBe(false);
      });
      expect(result.current.phase).toBe('invalid');
      unmount();
    } finally { vi.useRealTimers(); }
  });
  it('accepts completion exactly once', () => {
    vi.useFakeTimers();
    try {
      const { result, unmount } = renderHook(() => useGameSession());
      act(() => result.current.start());
      act(() => vi.advanceTimersByTime(2100));
      act(() => {
        expect(result.current.finish()).toBe(true);
        expect(result.current.finish()).toBe(false);
      });
      expect(result.current.phase).toBe('result');
      unmount();
    } finally { vi.useRealTimers(); }
  });
});
