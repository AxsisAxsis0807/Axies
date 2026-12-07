import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameRuntimeProps } from '@/games/registry';
import { settingNumber } from '@/games/registry';
import { inputMethodFromPointer, InputTracker } from '@/core/input/device';
import { mean, stdDev } from '@/core/scoring/stats';
import { monotonicNow } from '@/core/timing/clock';
import type { InputMethod } from '@/core/types';
import { useGlobalKeydown } from '@/games/shared/gameUtils';
import { cn } from '@/utils/cn';

const MIN_REACTION_MS = 120;
type Stage = 'wait' | 'go';

export default function StartReaction({ settings, finish, setHud, sound, t }: GameRuntimeProps) {
  const total = settingNumber(settings, 'trials', 5);
  const [stage, setStage] = useState<Stage>('wait');
  const [lights, setLights] = useState(0);
  const [lastMs, setLastMs] = useState<number | null>(null);
  const [falseStart, setFalseStart] = useState(false);
  const times = useRef<number[]>([]);
  const invalid = useRef(0);
  const goAt = useRef<number | null>(null);
  const timers = useRef<number[]>([]);
  const flashTimer = useRef<number | null>(null);
  useEffect(() => () => { if (flashTimer.current !== null) window.clearTimeout(flashTimer.current); }, []);
  const finished = useRef(false);
  const inputs = useRef(new InputTracker());

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  const complete = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    clearTimers();
    const values = times.current;
    finish({
      score: Math.round(mean(values)),
      unit: 'ms',
      lowerIsBetter: true,
      validTrials: values.length,
      invalidTrials: invalid.current,
      inputMethod: inputs.current.primary(),
      metrics: [
        { key: 'average', labelKey: 'result.average', value: mean(values), unit: 'ms' },
        { key: 'best', labelKey: 'result.best', value: Math.min(...values), unit: 'ms' },
        { key: 'worst', labelKey: 'result.worst', value: Math.max(...values), unit: 'ms' },
        { key: 'sd', labelKey: 'result.sd', value: stdDev(values), unit: 'ms' },
        { key: 'false', labelKey: 'result.invalidTrials', value: invalid.current, unit: 'count' },
      ],
    });
  }, [clearTimers, finish]);

  const scheduleTrial = useCallback(() => {
    clearTimers();
    setStage('wait');
    setLights(0);
    setLastMs(null);
    goAt.current = null;

    const schedule = (fn: () => void, ms: number) => {
      timers.current.push(window.setTimeout(fn, ms));
    };
    const t1 = 500 + Math.random() * 700;
    schedule(() => setLights(1), t1);
    schedule(() => setLights(2), t1 + 430);
    schedule(() => setLights(3), t1 + 860);
    schedule(
      () => {
        setLights(0);
        goAt.current = monotonicNow();
        setStage('go');
        sound.cue('go');
      },
      t1 + 860 + 600 + Math.random() * 1300,
    );
  }, [clearTimers, sound]);

  useEffect(() => {
    scheduleTrial();
    return clearTimers;
  }, [scheduleTrial, clearTimers]);

  useEffect(() => {
    setHud({
      scoreLabel: 'MS',
      scoreValue: lastMs === null ? '—' : String(lastMs),
      statusKey: stage === 'wait' ? 'game.start.wait' : 'game.start.go',
      trialIndex: Math.min(times.current.length + 1, total),
      trialTotal: total,
      progress: times.current.length / total,
      detail: `${times.current.length}/${total}`,
    });
  }, [stage, lastMs, setHud, total]);

  const launch = (method: InputMethod) => {
    if (finished.current) return;
    inputs.current.add(method);
    if (stage !== 'go' || goAt.current === null) {
      invalid.current += 1;
      sound.miss();
      setFalseStart(true);
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setFalseStart(false), 500);
      scheduleTrial();
      return;
    }
    const reaction = monotonicNow() - goAt.current;
    if (reaction < MIN_REACTION_MS) {
      invalid.current += 1;
      sound.miss();
      setFalseStart(true);
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setFalseStart(false), 500);
      scheduleTrial();
      return;
    }
    times.current.push(reaction);
    setLastMs(Math.round(reaction));
    sound.hit();
    if (times.current.length >= total) complete();
    else scheduleTrial();
  };

  useGlobalKeydown((event) => {
    if (event.repeat) return;
    if (event.code === 'Space' || event.code === 'Enter') {
      launch('keyboard');
      return true;
    }
    return false;
  });

  return (
    <div className="flex min-h-[320px] select-none flex-col items-center justify-center gap-5">
      <div className="flex items-center gap-4" aria-hidden="true">
        {[1, 2, 3].map((light) => (
          <span
            key={light}
            className={cn('h-12 w-12 rounded-full border-2 transition-colors duration-100')}
            style={{
              borderColor: lights >= light ? 'var(--c-danger)' : 'var(--c-line)',
              backgroundColor:
                lights >= light
                  ? 'var(--c-danger)'
                  : stage === 'go'
                    ? 'color-mix(in srgb, var(--c-success) 22%, var(--c-bg))'
                    : 'var(--c-bg)',
              boxShadow: lights >= light ? '0 0 24px color-mix(in srgb, var(--c-danger) 45%, transparent)' : undefined,
            }}
          />
        ))}
      </div>
      <p className="text-sm text-muted" aria-live="polite">
        {stage === 'wait' ? t('game.start.wait') : t('game.start.go')}
      </p>
      <button
        type="button"
        onPointerDown={(event) => {
          event.preventDefault();
          if (event.button !== 0 && event.pointerType === 'mouse') return;
          launch(inputMethodFromPointer(event.pointerType));
        }}
        className="flex h-24 w-full max-w-sm touch-manipulation items-center justify-center rounded-2xl border-2 text-lg font-bold"
        style={{
          borderColor: stage === 'go' ? 'var(--c-success)' : 'var(--c-line)',
          backgroundColor:
            stage === 'go'
              ? 'color-mix(in srgb, var(--c-success) 20%, var(--c-card))'
              : 'var(--c-surface)',
          color: 'var(--c-ink)',
        }}
      >
        {t('game.start.go')}
      </button>
      <div className="h-5 text-xs" aria-live="polite">
        {falseStart ? (
          <span style={{ color: 'var(--c-danger)' }}>{t('game.start.early')}</span>
        ) : (
          <span className="text-muted tabular">
            {times.current.length}/{total}
            {lastMs !== null ? ` · ${lastMs} ms` : ''}
          </span>
        )}
      </div>
    </div>
  );
}
