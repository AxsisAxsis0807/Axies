import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import type { GameRuntimeProps } from '@/games/registry/types';
import TapSpeed from './TapSpeed';

const time = vi.hoisted(() => ({ now: 0, frame: undefined as ((now: number) => void) | undefined }));
vi.mock('@/core/timing/clock', () => ({
  monotonicNow: () => time.now,
  startRafLoop: (fn: (now: number) => void) => {
    time.frame = fn;
    return () => { if (time.frame === fn) time.frame = undefined; };
  },
}));
function advance(now: number) { time.now = now; act(() => time.frame?.(now)); }
function press(now: number, repeat = false) {
  time.now = now;
  fireEvent.keyDown(window, { code: 'Space', key: ' ', repeat });
}
function props(duration = '5') {
  return {
    settings: { duration }, finish: vi.fn<GameRuntimeProps['finish']>(), setHud: vi.fn(),
    t: (key: Parameters<GameRuntimeProps['t']>[0]) => key,
    sound: { hit: vi.fn(), miss: vi.fn(), cue: vi.fn() },
  };
}
beforeEach(() => { time.now = 0; time.frame = undefined; vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('Tap Speed fixed window', () => {
  for (const duration of [5, 10, 20]) {
    it('uses the exact ' + duration + ' second window despite a delayed completion frame', () => {
      const p = props(String(duration));
      render(<TapSpeed {...p} />);
      press(100);
      press(200, true);
      press(duration * 1000 - 1);
      press(duration * 1000);
      press(duration * 1000 + 1);
      advance(duration * 1000 + 2000);
      expect(p.finish).toHaveBeenCalledTimes(1);
      expect(p.finish).toHaveBeenCalledWith(expect.objectContaining({
        score: 2 / duration, validTrials: 2, invalidTrials: 0, inputMethod: 'keyboard',
        metrics: expect.arrayContaining([expect.objectContaining({ key: 'duration', value: duration })]),
      }));
    });
  }
  it('does not restart the window when finish callback identity changes', () => {
    const p = props();
    const { rerender } = render(<TapSpeed {...p} />);
    press(100);
    advance(2500);
    const finish = vi.fn<GameRuntimeProps['finish']>();
    rerender(<TapSpeed {...p} finish={finish} />);
    press(4999);
    press(5000);
    advance(5500);
    expect(finish).toHaveBeenCalledWith(expect.objectContaining({ score: 0.4, validTrials: 2 }));
    expect(screen.getByRole('button')).toBeVisible();
    expect(p.finish).not.toHaveBeenCalled();
  });
});
