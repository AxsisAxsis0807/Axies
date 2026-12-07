import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameRuntimeProps } from '@/games/registry';
import { settingNumber } from '@/games/registry';
import { inputMethodFromPointer, InputTracker } from '@/core/input/device';
import { meanAbsoluteError, stdDev } from '@/core/scoring/stats';
import { monotonicNow, startRafLoop } from '@/core/timing/clock';
import type { InputMethod } from '@/core/types';
import { useGlobalKeydown } from '@/games/shared/gameUtils';
import { cn } from '@/utils/cn';

const HIT_WINDOW_MS = 180;
const LEAD_IN_MS = 800;

export default function BeatAccuracy({ settings, finish, setHud, sound, t }: GameRuntimeProps) {
  const bpm = settingNumber(settings, 'bpm', 120);
  const rounds = settingNumber(settings, 'rounds', 16);
  const interval = 60000 / bpm;
  const [base] = useState(() => monotonicNow());
  const [hits, setHits] = useState(0);
  const [remainingBeats, setRemainingBeats] = useState(rounds);
  const elapsedBeatsRef = useRef(0);
  const [lastError, setLastError] = useState<number | null>(null);
  const [flash, setFlash] = useState<'hit' | 'miss' | null>(null);

  const firstBeat = base + LEAD_IN_MS + interval / 2;
  const lastBeat = firstBeat + (rounds - 1) * interval;
  const endAt = lastBeat + interval / 2 + 220;

  const errorsRef = useRef<number[]>([]);
  const consumedRef = useRef<Set<number>>(new Set());
  const extraPressesRef = useRef(0);
  const finishedRef = useRef(false);
  const inputs = useRef(new InputTracker());
  const markerRef = useRef<HTMLSpanElement | null>(null);
  const flashTimer = useRef<number | null>(null);

  const complete = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const values = errorsRef.current;
    const missed = Math.max(0, rounds - values.length);
    // A missed beat costs the full judgement window. Extra presses cannot improve a score.
    const score = values.length > 0
      ? Math.min(1000, Math.round((values.reduce((sum, value) => sum + Math.abs(value), 0) + HIT_WINDOW_MS * (missed + extraPressesRef.current)) / rounds))
      : 1000;
    finish({
      score,
      unit: 'ms',
      lowerIsBetter: true,
      validTrials: values.length,
      invalidTrials: missed + extraPressesRef.current,
      inputMethod: inputs.current.primary(),
      metrics: [
        ...(values.length ? ([{
          key: 'meanError',
          labelKey: 'metric.meanError',
          value: values.length ? meanAbsoluteError(values) : 0,
          unit: 'ms',
        },
        {
          key: 'best',
          labelKey: 'result.best',
          value: values.length ? Math.min(...values.map(Math.abs)) : 0,
          unit: 'ms',
        },
        { key: 'sd', labelKey: 'result.sd', value: stdDev(values), unit: 'ms' }] as const).map(metric => ({ ...metric })) : []),
        { key: 'hits', labelKey: 'result.validTrials', value: values.length, unit: 'count' },
        {
          key: 'misses',
          labelKey: 'metric.misses',
          value: missed,
          unit: 'count',
        },
        { key: 'wrong', labelKey: 'game.fourkey.wrongPresses', value: extraPressesRef.current, unit: 'count' },
      ],
    });
  }, [finish, rounds]);

  const tap = useCallback(
    (method: InputMethod) => {
      if (finishedRef.current) return;
      const now = monotonicNow();
      const index = Math.round((now - firstBeat) / interval);
      if (index < 0 || index >= rounds) return;
      inputs.current.add(method);
      if (consumedRef.current.has(index)) {
        extraPressesRef.current += 1;
        sound.miss();
        setFlash('miss');
      } else {
        consumedRef.current.add(index);
        const beatTime = firstBeat + index * interval;
        const error = now - beatTime;
        if (Math.abs(error) <= HIT_WINDOW_MS) {
          errorsRef.current.push(error);
          setLastError(Math.round(error));
          setHits(errorsRef.current.length);
          sound.hit();
          setFlash('hit');
        } else {
          sound.miss();
          setFlash('miss');
        }
        setHud({
          scoreLabel: 'MS',
          scoreValue: String(Math.round(Math.abs(error))),
          statusKey: 'game.beat.label',
          trialIndex: consumedRef.current.size,
          trialTotal: rounds,
          progress: consumedRef.current.size / rounds,
        });
      }
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setFlash(null), 130);
    },
    [firstBeat, interval, rounds, setHud, sound],
  );

  const tapRef = useRef(tap);
  tapRef.current = tap;

  useEffect(() => {
    const stop = startRafLoop((now) => {
      const sweepStart = firstBeat - interval / 2;
      const elapsed = now - sweepStart;
      const position = elapsed <= 0 ? 0 : elapsed >= rounds * interval ? 1 : (elapsed / interval) % 1;
      const elapsedBeats = Math.min(rounds, Math.max(0, Math.floor((now - firstBeat - HIT_WINDOW_MS) / interval) + 1));
      if (elapsedBeats !== elapsedBeatsRef.current) {
        elapsedBeatsRef.current = elapsedBeats;
        setRemainingBeats(rounds - elapsedBeats);
      }
      if (markerRef.current) {
        markerRef.current.style.left = `${(position * 100).toFixed(2)}%`;
      }
      if (now >= endAt) {
        stop();
        complete();
      }
    });
    return stop;
  }, [complete, endAt, firstBeat, interval]);

  useEffect(() => {
    setHud({
      scoreLabel: 'MS',
      scoreValue: '—',
      statusKey: 'game.beat.label',
      trialIndex: 0,
      trialTotal: rounds,
      progress: 0,
    });
    return () => {
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    };
  }, [rounds, setHud]);

  useGlobalKeydown((event) => {
    if (event.repeat) return;
    if (event.code === 'Space' || event.code === 'Enter') {
      tapRef.current('keyboard');
      return true;
    }
    return false;
  });

  return (
    <div className="flex min-h-[320px] select-none flex-col items-center justify-center gap-5">
      <p className="text-sm text-muted">{t('game.beat.hint')}</p>
      <button
        type="button"
        aria-label={t('game.beat.label')}
        className="relative h-24 w-full max-w-lg touch-manipulation overflow-hidden rounded-xl border border-line"
        style={{ backgroundColor: 'var(--c-bg)' }}
        onPointerDown={(event) => {
          event.preventDefault();
          if (event.button !== 0 && event.pointerType === 'mouse') return;
          tap(inputMethodFromPointer(event.pointerType));
        }}
      >
        <span
          className="absolute inset-y-0 left-[25%] w-px"
          style={{ backgroundColor: 'var(--c-line)' }}
          aria-hidden="true"
        />
        <span
          className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2"
          style={{ backgroundColor: 'var(--c-muted)' }}
          aria-hidden="true"
        />
        <span
          ref={markerRef}
          data-testid="beat-marker"
          className={cn('absolute inset-y-0 w-[3px] -translate-x-1/2 rounded-full')}
          style={{
            left: '0%',
            backgroundColor:
              flash === 'hit'
                ? 'var(--c-success)'
                : flash === 'miss'
                  ? 'var(--c-danger)'
                  : 'var(--c-accent)',
          }}
          aria-hidden="true"
        />
      </button>

      <div className="flex items-center gap-6 text-center">
        <div>
          <div className="text-2xl font-bold tabular">{hits}</div>
          <div className="text-[11px] text-muted">{t('game.beat.hits')}</div>
        </div>
        <div>
          <div className="text-2xl font-bold tabular">{lastError === null ? '—' : lastError}</div>
          <div className="text-[11px] text-muted">{t('game.beat.lastError')}</div>
        </div>
        <div>
          <div className="text-2xl font-bold tabular" data-testid="beats-remaining">{remainingBeats}</div>
          <div className="text-[11px] text-muted">{t('game.beat.left')}</div>
        </div>
      </div>
    </div>
  );
}
