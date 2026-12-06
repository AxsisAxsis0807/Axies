import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameRuntimeProps } from '@/games/registry';
import { settingNumber } from '@/games/registry';
import { InputTracker } from '@/core/input/device';
import { mean, stdDev } from '@/core/scoring/stats';
import { monotonicNow } from '@/core/timing/clock';
import { randomInt } from '@/games/shared/gameUtils';

interface Target {
  x: number;
  y: number;
}

function nextTarget(previous?: Target): Target {
  let candidate: Target = { x: randomInt(10, 90), y: randomInt(13, 87) };
  if (previous) {
    let attempts = 0;
    while (
      Math.abs(candidate.x - previous.x) < 18 &&
      Math.abs(candidate.y - previous.y) < 18 &&
      attempts < 12
    ) {
      candidate = { x: randomInt(10, 90), y: randomInt(13, 87) };
      attempts += 1;
    }
  }
  return candidate;
}

export default function TargetRush({ settings, finish, setHud, sound, t }: GameRuntimeProps) {
  const total = settingNumber(settings, 'targets', 12);
  const [target, setTarget] = useState<Target>(() => nextTarget());
  const times = useRef<number[]>([]);
  const misses = useRef(0);
  const shownAt = useRef<number>(monotonicNow());
  const finished = useRef(false);
  const inputs = useRef(new InputTracker());
  const [lastMs, setLastMs] = useState<number | null>(null);

  const complete = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const values = times.current;
    finish({
      score: Math.round(mean(values)),
      unit: 'ms',
      lowerIsBetter: true,
      validTrials: values.length,
      invalidTrials: misses.current,
      inputMethod: inputs.current.primary(),
      metrics: [
        { key: 'average', labelKey: 'result.average', value: mean(values), unit: 'ms' },
        { key: 'best', labelKey: 'result.best', value: Math.min(...values), unit: 'ms' },
        { key: 'worst', labelKey: 'result.worst', value: Math.max(...values), unit: 'ms' },
        { key: 'sd', labelKey: 'result.sd', value: stdDev(values), unit: 'ms' },
        { key: 'misses', labelKey: 'metric.misses', value: misses.current, unit: 'count' },
      ],
    });
  }, [finish]);

  useEffect(() => {
    shownAt.current = monotonicNow();
    setHud({
      scoreLabel: 'MS',
      scoreValue: lastMs === null ? '—' : String(lastMs),
      statusKey: 'game.target.label',
      trialIndex: Math.min(times.current.length + 1, total),
      trialTotal: total,
      progress: times.current.length / total,
    });
  }, [target, lastMs, setHud, total]);

  const handleHit = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (finished.current) return;
    if (!event.isPrimary || (event.button !== 0 && event.pointerType === 'mouse')) return;
    const reaction = monotonicNow() - shownAt.current;
    times.current.push(reaction);
    inputs.current.addPointer(event.pointerType);
    setLastMs(Math.round(reaction));
    sound.hit();
    if (times.current.length >= total) {
      complete();
      return;
    }
    setTarget(nextTarget(target));
    shownAt.current = monotonicNow();
  };

  return (
    <div className="select-none">
      <div
        className="relative h-[clamp(260px,46vh,400px)] w-full overflow-hidden rounded-xl border border-line"
        style={{
          backgroundColor: 'var(--c-bg)',
          backgroundImage: 'radial-gradient(circle at 50% 50%, var(--c-glow), transparent 70%)',
          touchAction: 'manipulation',
        }}
        onPointerDown={(event) => {
          if (finished.current) return;
          if (!event.isPrimary || (event.button !== 0 && event.pointerType === 'mouse')) return;
          inputs.current.addPointer(event.pointerType);
          misses.current += 1;
          sound.miss();
          setHud({ scoreLabel: 'MS', scoreValue: lastMs === null ? '—' : String(lastMs) });
        }}
      >
        <button
          type="button"
          aria-label={t('game.target.label')}
          onPointerDown={handleHit}
          className="absolute flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 touch-manipulation items-center justify-center rounded-full border-[3px] transition-[left,top] duration-75"
          style={{
            left: `${target.x}%`,
            top: `${target.y}%`,
            borderColor: 'var(--c-accent)',
            backgroundColor: 'var(--c-card)',
            boxShadow: '0 0 0 6px color-mix(in srgb, var(--c-accent) 12%, transparent)',
          }}
        >
          <span
            className="block h-6 w-6 rounded-full"
            style={{ backgroundColor: 'var(--c-accent)' }}
            aria-hidden="true"
          />
        </button>
      </div>
      <p className="mt-2 text-center text-xs text-muted">
        {times.current.length}/{total} · {lastMs === null ? '—' : `${lastMs} ms`} ·{' '}
        {t('metric.misses')} {misses.current}
      </p>
    </div>
  );
}
