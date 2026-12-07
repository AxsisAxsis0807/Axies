import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameRuntimeProps } from '@/games/registry/types';
import ChoiceReaction from './ChoiceReaction';

const clock = vi.hoisted(() => ({ now: 0 }));
vi.mock('@/core/timing/clock', () => ({ monotonicNow: () => clock.now }));

beforeEach(() => { clock.now = 0; vi.useFakeTimers(); vi.spyOn(Math, 'random').mockReturnValue(0); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('Choice Reaction charged scoring and monotonic deadline', () => {
  it('rejects deadline inputs even when the timeout callback has not fired', () => {
    const p = {
      settings: { trials: '12' },
      finish: vi.fn<GameRuntimeProps['finish']>(),
      setHud: vi.fn<GameRuntimeProps['setHud']>(),
      sound: { hit: vi.fn(), miss: vi.fn(), cue: vi.fn() },
      t: (key: Parameters<GameRuntimeProps['t']>[0]) => key,
    };
    render(<ChoiceReaction {...p} />);
    for (let trial = 0; trial < 12; trial++) {
      clock.now += 500;
      act(() => { vi.advanceTimersByTime(500); });
      expect(screen.getByTestId('choice-stimulus')).not.toHaveAttribute('aria-label', 'game.choice.wait');
      // Advance the measured clock without executing the pending browser timeout.
      clock.now += trial === 0 ? 100 : 2000;
      fireEvent.keyDown(window, { code: 'ArrowLeft', key: 'ArrowLeft' });
      fireEvent.keyDown(window, { code: 'ArrowLeft', key: 'ArrowLeft' });
      clock.now += 350;
      act(() => { vi.advanceTimersByTime(350); });
    }
    expect(p.finish).toHaveBeenCalledTimes(1);
    expect(p.finish).toHaveBeenCalledWith(expect.objectContaining({
      score: 2.7, validTrials: 1, invalidTrials: 11, inputMethod: 'keyboard',
      metrics: expect.arrayContaining([
        expect.objectContaining({ key: 'timeouts', value: 11 }),
        expect.objectContaining({ key: 'rt', value: 100 }),
      ]),
    }));
  });
});

it('accepts semantic keyboard activation exactly once and keeps live correct count', () => {
  const p = {
    settings: { trials: '12' },
    finish: vi.fn<GameRuntimeProps['finish']>(),
    setHud: vi.fn<GameRuntimeProps['setHud']>(),
    sound: { hit: vi.fn(), miss: vi.fn(), cue: vi.fn() },
    t: (key: Parameters<GameRuntimeProps['t']>[0]) => key,
  };
  render(<ChoiceReaction {...p} />);
  for (let trial = 0; trial < 12; trial++) {
    clock.now += 500;
    act(() => { vi.advanceTimersByTime(500); });
    const label = screen.getByTestId('choice-stimulus').getAttribute('aria-label')!;
    clock.now += 120;
    fireEvent.click(screen.getByRole('button', { name: label, exact: true }), { detail: 0 });
    expect(p.setHud).toHaveBeenLastCalledWith(expect.objectContaining({ scoreValue: String(trial + 1) }));
    clock.now += 350;
    act(() => { vi.advanceTimersByTime(350); });
  }
  expect(p.finish).toHaveBeenCalledTimes(1);
  expect(p.finish).toHaveBeenCalledWith(expect.objectContaining({ score: 500, validTrials: 12, invalidTrials: 0, inputMethod: 'keyboard' }));
});
