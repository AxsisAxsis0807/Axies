import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameRuntimeProps } from '@/games/registry/types';
import VisualMemory from './VisualMemory';

function props() {
  return {
    settings: { rounds: '6', grid: '4' },
    finish: vi.fn<GameRuntimeProps['finish']>(),
    setHud: vi.fn<GameRuntimeProps['setHud']>(),
    sound: { hit: vi.fn(), miss: vi.fn(), cue: vi.fn() },
    t: (key: Parameters<GameRuntimeProps['t']>[0]) => key,
  };
}
beforeEach(() => { vi.useFakeTimers(); vi.spyOn(Math, 'random').mockReturnValue(0.99); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('Visual Memory bounded recall', () => {
  it.each([true, false])('finishes all rounds with distinct attempt limits (perfect=%s)', (perfect) => {
    const p = props();
    render(<VisualMemory {...p} />);
    const grid = screen.getByTestId('memory-grid');
    for (let round = 0; round < 6; round++) {
      const count = 3 + Math.floor(round / 2);
      expect(grid).toHaveAttribute('data-round', String(round + 1));
      act(() => { vi.advanceTimersByTime(500 + count * 480 + 150); });
      const buttons = within(grid).getAllByRole('button');
      // Deterministic shuffle leaves cells 0..count-1 lit.
      const chosen = perfect ? Array.from({ length: count }, (_, i) => i) : Array.from({ length: count }, (_, i) => 15 - i);
      for (const index of chosen) {
        fireEvent.click(buttons[index]!, { detail: 0 });
        fireEvent.click(buttons[index]!, { detail: 0 });
      }
      expect(screen.getByTestId('memory-attempts')).toHaveTextContent(count + '/' + count);
      // Extra distinct input after the round closes cannot change the result.
      fireEvent.click(buttons[7]!, { detail: 0 });
      act(() => { vi.advanceTimersByTime(380); });
    }
    expect(p.finish).toHaveBeenCalledTimes(1);
    expect(p.finish).toHaveBeenCalledWith(expect.objectContaining({
      score: perfect ? 24 : 0, validTrials: perfect ? 24 : 0,
      invalidTrials: perfect ? 0 : 24, inputMethod: 'keyboard',
      metrics: expect.arrayContaining([expect.objectContaining({ key: 'accuracy', value: perfect ? 100 : 0 })]),
    }));
  });
});
