import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameRuntimeProps } from '@/games/registry';
import { settingNumber } from '@/games/registry';
import type { InputMethod } from '@/core/types';
import { inputMethodFromPointer, InputTracker } from '@/core/input/device';
import { mean, stdDev } from '@/core/scoring/stats';
import { monotonicNow } from '@/core/timing/clock';
import { useGlobalKeydown } from '@/games/shared/gameUtils';
import { cn } from '@/utils/cn';

type Stage = 'wait' | 'go';

const MIN_REACTION_MS = 120;
const MAX_REACTION_MS = 3000;

export default function ReactionTime({ settings, finish, setHud, sound, t }: GameRuntimeProps) {
  const total = settingNumber(settings, 'trials', 5);
  const [stage, setStage] = useState<Stage>('wait');
  const [lastMs, setLastMs] = useState<number | null>(null);
  const [notice, setNotice] = useState<'early' | 'slow' | null>(null);
  const times = useRef<number[]>([]);
  const invalid = useRef(0);
  const greenAt = useRef<number | null>(null);
  const timer = useRef<number | null>(null);
  const noticeTimer = useRef<number | null>(null);
  const finished = useRef(false);
  const inputs = useRef(new InputTracker());

  const clearTimer = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const flashNotice = useCallback((kind: 'early' | 'slow') => {
    if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current);
    setNotice(kind);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 700);
  }, []);

  const complete = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    clearTimer();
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
        { key: 'early', labelKey: 'metric.early', value: invalid.current, unit: 'count' },
      ],
    });
  }, [clearTimer, finish]);

  const scheduleTrial = useCallback(() => {
    clearTimer();
    setStage('wait');
    greenAt.current = null;
    setLastMs(null);
    timer.current = window.setTimeout(
      () => {
        greenAt.current = monotonicNow();
        setStage('go');
        sound.cue('go');
      },
      Math.round(900 + Math.random() * 1900),
    );
  }, [clearTimer, sound]);

  useEffect(() => {
    scheduleTrial();
    return () => {
      clearTimer();
      if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current);
    };
  }, [scheduleTrial, clearTimer]);

  useEffect(() => {
    setHud({
      scoreLabel: 'MS',
      scoreValue: lastMs === null ? '—' : String(lastMs),
      statusKey: stage === 'wait' ? 'game.reaction.wait' : 'game.reaction.go',
      trialIndex: Math.min(times.current.length + 1, total),
      trialTotal: total,
      progress: times.current.length / total,
    });
  }, [stage, lastMs, setHud, total]);

  const handleInput = useCallback(
    (method: InputMethod) => {
      if (finished.current) return;
      inputs.current.add(method);
      if (stage !== 'go' || greenAt.current === null) {
        invalid.current += 1;
        sound.miss();
        flashNotice('early');
        scheduleTrial();
        return;
      }
      const reaction = monotonicNow() - greenAt.current;
      if (reaction < MIN_REACTION_MS) {
        invalid.current += 1;
        sound.miss();
        flashNotice('early');
        scheduleTrial();
        return;
      }
      // A response this slow is a distraction, not a reaction measurement.
      if (reaction > MAX_REACTION_MS) {
        invalid.current += 1;
        sound.miss();
        flashNotice('slow');
        scheduleTrial();
        return;
      }
      times.current.push(reaction);
      setLastMs(Math.round(reaction));
      sound.hit();
      if (times.current.length >= total) {
        complete();
      } else {
        scheduleTrial();
      }
    },
    [complete, flashNotice, scheduleTrial, sound, stage, total],
  );

  useGlobalKeydown((event) => {
    if (event.repeat) return;
    if (event.code === 'Space' || event.code === 'Enter') {
      handleInput('keyboard');
      return true;
    }
    return false;
  });

  return (
    <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 py-4 select-none">
      <p className="text-sm text-muted">
        {stage === 'wait' ? t('game.reaction.wait') : t('game.reaction.go')}
      </p>
      <button
        type="button"
        aria-label={stage === 'wait' ? t('game.reaction.wait') : t('game.reaction.go')}
        onPointerDown={(event) => {
          if (event.button !== 0 && event.pointerType === 'mouse') return;
          handleInput(inputMethodFromPointer(event.pointerType));
        }}
        onContextMenu={(event) => event.preventDefault()}
        className={cn(
          'flex h-56 w-full max-w-md touch-manipulation flex-col items-center justify-center gap-2 rounded-2xl border-2 text-xl font-bold transition-colors duration-75',
          stage === 'go'
            ? 'border-transparent text-[#062019]'
            : 'border-line text-muted',
          notice !== null && 'animate-pulse',
        )}
        style={{
          backgroundColor:
            stage === 'go'
              ? notice !== null
                ? 'var(--c-warning)'
                : 'var(--c-success)'
              : 'var(--c-surface)',
        }}
      >
        <span>{stage === 'go' ? t('game.reaction.goLabel') : t('game.reaction.waitLabel')}</span>
        <span className="text-sm font-medium opacity-70">
          {lastMs === null ? `${times.current.length}/${total}` : `${lastMs} ms`}
        </span>
      </button>
      <p className="h-5 text-xs" style={{ color: 'var(--c-warning)' }} aria-live="polite">
        {notice === 'early'
          ? t('game.reaction.early')
          : notice === 'slow'
            ? t('game.reaction.slow')
            : ''}
      </p>
    </div>
  );
}
