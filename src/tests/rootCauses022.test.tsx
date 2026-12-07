import { act, fireEvent, render, renderHook, screen, cleanup } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import type { GameRuntimeProps } from '@/games/registry/types';
import { AppDataProvider, useAppData } from '@/core/storage/AppDataContext';
import { createInitialState, sanitizeRecord, MAX_RECORDS } from '@/core/storage/schema';
import { STORAGE_KEY, BACKUP_KEY, IMPORT_JOURNAL_KEY, persistState, getRecoveryRaw, readBackup } from '@/core/storage/storage';
import { GAME_CATALOG } from '@/games/registry/catalog';
import { scoreRank } from '@/core/scoring/records';
import BeatAccuracy from '@/games/rhythm/BeatAccuracy';
import FourKeyAccuracy from '@/games/rhythm/FourKeyAccuracy';
import VisualMemory from '@/games/memory/VisualMemory';
import ChoiceReaction from '@/games/general/ChoiceReaction';
import TargetRush from '@/games/aim/TargetRush';

const clock = vi.hoisted(() => ({ now: 0, frame: undefined as ((now: number) => void) | undefined }));
vi.mock('@/core/timing/clock', () => ({
  monotonicNow: () => clock.now,
  startRafLoop: (fn: (now: number) => void) => {
    clock.frame = fn;
    return () => { if (clock.frame === fn) clock.frame = undefined; };
  },
}));
function props(settings: GameRuntimeProps['settings'] = {}) {
  return {
    settings, finish: vi.fn<GameRuntimeProps['finish']>(), setHud: vi.fn(),
    t: (key: Parameters<GameRuntimeProps['t']>[0]) => key,
    sound: { hit: vi.fn(), miss: vi.fn(), cue: vi.fn() },
  };
}
function press(code: string, now: number) {
  clock.now = now;
  fireEvent.keyDown(window, { code, key: code === 'Space' ? ' ' : code, repeat: false });
}
function frame(now: number) { clock.now = now; act(() => clock.frame?.(now)); }
function tick(ms: number) { act(() => vi.advanceTimersByTime(ms)); }

beforeEach(() => { clock.now = 0; clock.frame = undefined; vi.useFakeTimers(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('Diagnostic witnesses on unchanged 020 runtime (passing means defect reproduced)', () => {
  it('D01: one perfect beat produces Grandmaster despite 15 misses', () => {
    const p = props({ bpm: '120', rounds: '16' });
    render(<BeatAccuracy {...p} />);
    press('Space', 1050);
    frame(10000);
    expect(p.finish).toHaveBeenCalledWith(expect.objectContaining({ score: 0, validTrials: 1, invalidTrials: 15 }));
    expect(scoreRank(GAME_CATALOG.find(g => g.id === 'beat')!, p.finish.mock.calls[0]![0].score)).toBe('GRANDMASTER');
  });
  it('D02: full note coverage and one stray press still yield 100 percent', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.1);
    const p = props({ bpm: '120', mode: 'notes' });
    render(<AppDataProvider><FourKeyAccuracy {...p} /></AppDataProvider>);
    press('KeyJ', 1000);
    for (let i = 0; i < 24; i++) press('KeyD', 1600 + i * 500);
    frame(14000);
    expect(p.finish).toHaveBeenCalledWith(expect.objectContaining({ score: 100, validTrials: 24, invalidTrials: 1 }));
  });
  it('D03: all six memory rounds with deliberate wrong selections still give 24 points and 100 percent', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.1);
    const p = props({ rounds: '6', grid: '4' });
    render(<VisualMemory {...p} />);
    for (let round = 0; round < 6; round++) {
      const count = 3 + Math.floor(round / 2);
      const seen: number[] = [];
      tick(500);
      for (let i = 0; i < count; i++) {
        const buttons = screen.getByTestId('memory-grid').querySelectorAll('button');
        const lit = Array.from(buttons).findIndex(b => b.style.transform === 'scale(0.94)');
        expect(lit).toBeGreaterThanOrEqual(0);
        seen.push(lit);
        tick(480);
      }
      tick(150);
      const buttons = screen.getByTestId('memory-grid').querySelectorAll('button');
      fireEvent.click(buttons[Array.from(buttons).findIndex((_b, i) => !seen.includes(i))]!, { detail: 0 });
      for (const index of seen) fireEvent.click(buttons[index]!, { detail: 0 });
      tick(380);
    }
    expect(p.finish).toHaveBeenCalledWith(expect.objectContaining({
      score: 24, validTrials: 24, invalidTrials: 6,
      metrics: expect.arrayContaining([expect.objectContaining({ key: 'accuracy', value: 100 })]),
    }));
    expect(scoreRank(GAME_CATALOG.find(g => g.id === 'memory')!, 24)).toBe('DIAMOND');
  });
  it('D04: choice input after 2000ms is accepted if the timeout callback has not run', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const p = props({ trials: '12' });
    render(<ChoiceReaction {...p} />);
    for (let i = 0; i < 12; i++) {
      clock.now += 500;
      tick(500);
      expect(screen.getByTestId('choice-stimulus')).toHaveAttribute('aria-label', 'direction.left');
      press('ArrowLeft', clock.now + 2001);
      tick(350);
    }
    expect(p.finish).toHaveBeenCalledWith(expect.objectContaining({ validTrials: 12, invalidTrials: 0 }));
  });
  it('D05: batched primary-pointer events can consume multiple Target Rush hits before a new target commit', () => {
    const p = props({ targets: '12' });
    render(<TargetRush {...p} />);
    const button = screen.getByRole('button');
    act(() => {
      for (let i = 0; i < 12; i++) {
        clock.now = 200;
        const event = new Event('pointerdown', { bubbles: true, cancelable: true });
        Object.assign(event, { button: 0, isPrimary: true, pointerType: 'mouse' });
        button.dispatchEvent(event);
      }
    });
    expect(p.finish).toHaveBeenCalledWith(expect.objectContaining({ validTrials: 12 }));
  });
  it('D06: adding record 2001 silently drops the first record', async () => {
    const base = sanitizeRecord({ id: 'r0', gameId: 'reaction', slug: 'reaction-time', score: 215, unit: 'ms', lowerIsBetter: true, playedAt: 1, rulesVersion: '1.1.0' })!;
    const initial = { ...createInitialState(), records: Array.from({ length: MAX_RECORDS }, (_, i) => ({ ...base, id: 'r' + i, playedAt: i + 1 })) };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    const { result } = renderHook(() => useAppData(), { wrapper: AppDataProvider });
    expect(result.current.records).toHaveLength(MAX_RECORDS);
    await act(async () => { result.current.addRecord({ ...base, id: 'new', playedAt: MAX_RECORDS + 1 }); });
    expect(result.current.records).toHaveLength(MAX_RECORDS);
    expect(result.current.records[0]?.id).toBe('r1');
    expect(result.current.records.at(-1)?.id).toBe('new');
  });
  it('D07: malformed journal hides intact backup and blocks writes without exposing recovery raw', () => {
    const state = createInitialState();
    const raw = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, raw);
    localStorage.setItem(BACKUP_KEY, raw);
    localStorage.setItem(IMPORT_JOURNAL_KEY, '{bad');
    expect(persistState(state, raw)).toMatchObject({ ok: false, reason: 'conflict' });
    expect(readBackup()).toBeNull();
    expect(getRecoveryRaw()).toBeNull();
    expect(localStorage.getItem(BACKUP_KEY)).toBe(raw);
    expect(localStorage.getItem(IMPORT_JOURNAL_KEY)).toBe('{bad');
  });
});
