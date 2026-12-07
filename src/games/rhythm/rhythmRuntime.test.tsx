import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import type { GameRuntimeProps } from '@/games/registry/types';
import { AppDataProvider } from '@/core/storage/AppDataContext';
import BeatAccuracy from './BeatAccuracy';
import FourKeyAccuracy from './FourKeyAccuracy';

const time = vi.hoisted(() => ({ now: 0, frame: undefined as ((now: number) => void) | undefined }));
vi.mock('@/core/timing/clock', () => ({
  monotonicNow: () => time.now,
  startRafLoop: (fn: (now: number) => void) => {
    time.frame = fn;
    return () => { if (time.frame === fn) time.frame = undefined; };
  },
}));

function advance(now: number) {
  time.now = now;
  act(() => time.frame?.(now));
}

function press(code: string, now: number, repeat = false) {
  time.now = now;
  fireEvent.keyDown(window, { code, key: code === 'Space' ? ' ' : code.slice(3).toLowerCase(), repeat });
}

function props(settings: GameRuntimeProps['settings'] = {}) {
  return {
    settings, finish: vi.fn<GameRuntimeProps['finish']>(), setHud: vi.fn(),
    t: (key: Parameters<GameRuntimeProps['t']>[0]) => key,
    sound: { hit: vi.fn(), miss: vi.fn(), cue: vi.fn() },
  };
}

beforeEach(() => { time.now = 0; time.frame = undefined; vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('Beat Accuracy runtime', () => {
  it('counts inclusive boundaries, missed beats and duplicate penalties', () => {
    const p = props({ bpm: '120', rounds: '16' });
    render(<BeatAccuracy {...p} />);
    const marker = screen.getByTestId('beat-marker');
    advance(400);
    expect(marker.style.left).toBe('0%');
    expect(screen.getByTestId('beats-remaining')).toHaveTextContent('16');
    press('Space', 870); // first beat, -180ms
    advance(1050);
    expect(marker.style.left).toBe('50%');
    press('Space', 1050); // duplicate
    press('Space', 1730); // second beat, +180ms
    press('Space', 2050, true); // held key: ignored
    advance(2231);
    expect(screen.getByTestId('beats-remaining')).toHaveTextContent('13');
    advance(10000);
    expect(p.finish).toHaveBeenCalledTimes(1);
    expect(p.finish).toHaveBeenCalledWith(expect.objectContaining({
      score: 191, validTrials: 2, invalidTrials: 15, inputMethod: 'keyboard',
    }));
    expect(p.sound.hit).toHaveBeenCalledTimes(2);
    expect(p.sound.miss).toHaveBeenCalledTimes(1);
  });
  it('does not allow an out-of-window press to count as a valid hit', () => {
    const p = props({ bpm: '120', rounds: '16' });
    render(<BeatAccuracy {...p} />);
    press('Space', 869);
    advance(10000);
    expect(p.finish).toHaveBeenCalledWith(expect.objectContaining({
      score: 1000, validTrials: 0, invalidTrials: 16, inputMethod: 'keyboard',
    }));
  });
});

describe('Four-Key Accuracy runtime', () => {
  it('centres notes on the line and accepts all 30 notes including six simultaneous chords', () => {
    // Alternate lanes deterministically, ensuring the chord lane differs from the first.
    let calls = 0;
    vi.spyOn(Math, 'random').mockImplementation(() => ((calls++ % 4) + 0.5) / 4);
    const p = props({ bpm: '120', mode: 'chords' });
    const { container } = render(<AppDataProvider><FourKeyAccuracy {...p} /></AppDataProvider>);
    const lanes = Array.from(container.querySelectorAll('button'));
    const keys = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
    // Read rendered notes at the judgement line, not internal chart data.
    for (let i = 0; i < 24; i++) {
      const now = 1600 + 500 * i;
      advance(now);
      const matching = lanes.flatMap((lane, laneIndex) =>
        Array.from(lane.querySelectorAll<HTMLElement>('[data-testid="falling-note"]'))
          .filter(note => note.style.transform === 'translateY(261.0px)' && note.style.opacity !== '0')
          .map(() => keys[laneIndex]!));
      expect(matching).toHaveLength(i % 4 === 3 ? 2 : 1);
      matching.forEach(key => press(key, now));
    }
    advance(14000);
    expect(p.finish).toHaveBeenCalledTimes(1);
    expect(p.finish).toHaveBeenCalledWith(expect.objectContaining({
      score: 100, validTrials: 30, invalidTrials: 0, inputMethod: 'keyboard',
    }));
  });
  it('rejects repeated keydowns and reports stray presses separately from missed notes', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.1);
    const p = props({ bpm: '120', mode: 'notes' });
    render(<AppDataProvider><FourKeyAccuracy {...p} /></AppDataProvider>);
    press('KeyD', 1419); // 181ms early
    press('KeyD', 1420); // inclusive -180ms
    press('KeyD', 1600, true);
    press('KeyJ', 1600); // wrong lane
    press('KeyD', 2280); // inclusive +180ms on the next note
    advance(14000);
    expect(p.finish).toHaveBeenCalledWith(expect.objectContaining({
      score: 7.7, validTrials: 2, invalidTrials: 24, inputMethod: 'keyboard',
      metrics: expect.arrayContaining([
        expect.objectContaining({ key: 'misses', value: 22 }),
        expect.objectContaining({ key: 'wrong', value: 2 }),
      ]),
    }));
  });
});

describe('rhythm scoring anti-spam regression', () => {
  it('does not award a top score for a single perfectly timed beat', () => {
    const p = props({ bpm: '120', rounds: '16' });
    render(<BeatAccuracy {...p} />);
    press('Space', 1050);
    advance(10000);
    expect(p.finish).toHaveBeenCalledWith(expect.objectContaining({
      score: 169, validTrials: 1, invalidTrials: 15,
    }));
  });
  it('preserves a zero timing-error score for a complete clean run', () => {
    const p = props({ bpm: '120', rounds: '16' });
    render(<BeatAccuracy {...p} />);
    for (let i = 0; i < 16; i++) press('Space', 1050 + i * 500);
    advance(10000);
    expect(p.finish).toHaveBeenCalledWith(expect.objectContaining({
      score: 0, validTrials: 16, invalidTrials: 0,
    }));
  });
  it('penalizes all-lane spamming even if every note is hit', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.1);
    const p = props({ bpm: '120', mode: 'notes' });
    render(<AppDataProvider><FourKeyAccuracy {...p} /></AppDataProvider>);
    for (let i = 0; i < 24; i++) {
      const now = 1600 + i * 500;
      for (const code of ['KeyD', 'KeyF', 'KeyJ', 'KeyK']) press(code, now);
    }
    advance(14000);
    expect(p.finish).toHaveBeenCalledWith(expect.objectContaining({
      score: 25, validTrials: 24, invalidTrials: 72,
    }));
  });
  it('generates chords even with a constant random source', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const p = props({ bpm: '120', mode: 'chords' });
    render(<AppDataProvider><FourKeyAccuracy {...p} /></AppDataProvider>);
    for (let i = 0; i < 24; i++) {
      const now = 1600 + i * 500;
      press('KeyD', now);
      if (i % 4 === 3) press('KeyF', now);
    }
    advance(14000);
    expect(p.finish).toHaveBeenCalledWith(expect.objectContaining({
      score: 100, validTrials: 30, invalidTrials: 0,
    }));
  });
});
