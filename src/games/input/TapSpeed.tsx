import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameRuntimeProps } from '@/games/registry';
import { settingNumber } from '@/games/registry';
import { inputMethodFromPointer, InputTracker } from '@/core/input/device';
import { monotonicNow, startRafLoop } from '@/core/timing/clock';
import { roundTo } from '@/core/scoring/stats';
import type { InputMethod } from '@/core/types';
import { useGlobalKeydown } from '@/games/shared/gameUtils';
import { cn } from '@/utils/cn';

export default function TapSpeed({ settings, finish, setHud, sound, t }: GameRuntimeProps) {
  const durationSec = settingNumber(settings, 'duration', 5);
  const durationMs = durationSec * 1000;
  const [taps, setTaps] = useState(0);
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const [pressed, setPressed] = useState(false);
  const tapsRef = useRef(0);
  const [startedAt] = useState(() => monotonicNow());
  const endAt = startedAt + durationMs;
  const finished = useRef(false);
  const inputs = useRef(new InputTracker());
  const lastHudAt = useRef(0);
  const flashTimer = useRef<number | null>(null);
  useEffect(() => () => { if (flashTimer.current !== null) window.clearTimeout(flashTimer.current); }, []);

  const complete = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const elapsedSec = durationSec;
    const tps = roundTo(tapsRef.current / elapsedSec, 2);
    finish({
      score: tps,
      unit: 'TPS',
      lowerIsBetter: false,
      validTrials: tapsRef.current,
      invalidTrials: 0,
      inputMethod: inputs.current.primary(),
      metrics: [
        { key: 'taps', labelKey: 'metric.taps', value: tapsRef.current, unit: 'count' },
        { key: 'duration', labelKey: 'metric.duration', value: elapsedSec, unit: 'sec' },
        { key: 'tps', labelKey: 'game.taps.label', value: tps, unit: 'tps' },
      ],
    });
  }, [durationSec, finish]);

  useEffect(() => {
    const stop = startRafLoop((now) => {
      const left = Math.max(0, endAt - now);
      if (now - lastHudAt.current > 100) {
        lastHudAt.current = now;
        setRemainingMs(left);
        setHud({
          scoreLabel: 'TPS',
          scoreValue: roundTo(tapsRef.current / Math.max(0.001, Math.min(durationSec, (now - startedAt) / 1000)), 2).toFixed(2),
          detail: `${(left / 1000).toFixed(1)}s`,
          progress: 1 - left / durationMs,
          statusKey: 'game.taps.label',
        });
      }
      if (left <= 0) {
        stop();
        setRemainingMs(0);
        complete();
      }
    });
    return stop;
  }, [complete, durationMs, durationSec, endAt, startedAt, setHud]);

  const tap = useCallback(
    (method: InputMethod) => {
      if (finished.current || monotonicNow() >= endAt) return;
      tapsRef.current += 1;
      inputs.current.add(method);
      setTaps(tapsRef.current);
      setPressed(true);
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setPressed(false), 80);
      sound.hit();
      setHud({ scoreLabel: 'TPS', scoreValue: roundTo(tapsRef.current / Math.max(0.001, Math.min(durationSec, (monotonicNow() - startedAt) / 1000)), 2).toFixed(2), progress: 1 - Math.max(0, endAt - monotonicNow()) / durationMs });
    },
    [durationMs, durationSec, endAt, startedAt, setHud, sound],
  );

  useGlobalKeydown((event) => {
    if (event.code !== 'Space' && event.code !== 'Enter') return false;
    if (event.repeat) return true;
    tap('keyboard');
    return true;
  });

  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 select-none">
      <div className="text-center">
        <div className="text-5xl font-extrabold tabular" style={{ color: 'var(--c-accent)' }}>
          {taps}
        </div>
        <div className="mt-1 text-xs text-muted">
          {t('game.taps.remaining', { seconds: (remainingMs / 1000).toFixed(1) })}
        </div>
      </div>
      <button
        type="button"
        aria-label={t('game.taps.hint')}
        onPointerDown={(event) => {
          if (event.button !== 0 && event.pointerType === 'mouse') return;
          event.preventDefault();
          tap(inputMethodFromPointer(event.pointerType));
        }}
        className={cn(
          'flex h-40 w-full max-w-sm touch-manipulation items-center justify-center rounded-2xl border-2 text-lg font-bold transition-transform duration-75',
          pressed && 'scale-[0.98]',
        )}
        style={{
          borderColor: 'var(--c-accent)',
          backgroundColor: 'color-mix(in srgb, var(--c-accent) 12%, var(--c-card))',
          color: 'var(--c-ink)',
        }}
      >
        {t('game.taps.hint')}
      </button>
    </div>
  );
}
