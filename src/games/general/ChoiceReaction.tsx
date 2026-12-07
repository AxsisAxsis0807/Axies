import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, type LucideIcon } from 'lucide-react';
import type { GameRuntimeProps } from '@/games/registry';
import { settingNumber } from '@/games/registry';
import { inputMethodFromPointer, InputTracker } from '@/core/input/device';
import { monotonicNow } from '@/core/timing/clock';
import { cpmScoringTime, throughput } from '@/core/scoring/stats';
import type { InputMethod } from '@/core/types';
import { directionKey } from '@/core/i18n/labels';
import { pick, randomInt, useGlobalKeydown } from '@/games/shared/gameUtils';
import { cn } from '@/utils/cn';

type Direction = 'left' | 'right' | 'up' | 'down';

const DIRECTIONS: Direction[] = ['left', 'right', 'up', 'down'];
const ICONS: Record<Direction, LucideIcon> = {
  left: ArrowLeft,
  right: ArrowRight,
  up: ArrowUp,
  down: ArrowDown,
};
const KEY_MAP: Record<string, Direction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  KeyA: 'left',
  KeyD: 'right',
  KeyW: 'up',
  KeyS: 'down',
};

const TIMEOUT_MS = 2000;

export default function ChoiceReaction({ settings, finish, setHud, sound, t }: GameRuntimeProps) {
  const total = settingNumber(settings, 'trials', 12);
  const [phase, setPhase] = useState<'waiting' | 'stimulus' | 'between'>('waiting');
  const [stimulus, setStimulus] = useState<Direction | null>(null);
  const [feedback, setFeedback] = useState<'hit' | 'miss' | null>(null);
  const [answered, setAnswered] = useState(0);
  const shownAt = useRef(0);
  const stats = useRef({ correct: 0, wrong: 0, timeouts: 0, scoreTime: 0, rtSumCorrect: 0 });
  const finished = useRef(false);
  const inputs = useRef(new InputTracker());
  const answerRef = useRef<(direction: Direction | null, method?: InputMethod) => void>(() => undefined);
  const currentRef = useRef<Direction | null>(null);

  const complete = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const { correct, wrong, timeouts, rtSumCorrect } = stats.current;
    const answeredCount = correct + wrong + timeouts;
    const meanCorrect = correct > 0 ? rtSumCorrect / correct : 0;
    finish({
      score: throughput(correct, stats.current.scoreTime),
      unit: 'cpm',
      lowerIsBetter: false,
      validTrials: correct,
      invalidTrials: wrong + timeouts,
      inputMethod: inputs.current.primary(),
      metrics: [
        { key: 'correct', labelKey: 'metric.correct', value: correct, unit: 'count' },
        { key: 'misses', labelKey: 'metric.misses', value: wrong, unit: 'count' },
        { key: 'timeouts', labelKey: 'metric.timeouts', value: timeouts, unit: 'count' },
        {
          key: 'accuracy',
          labelKey: 'metric.accuracy',
          value: answeredCount > 0 ? (correct / answeredCount) * 100 : 0,
          unit: '%',
        },
        { key: 'rt', labelKey: 'metric.reactionTime', value: meanCorrect, unit: 'ms' },
      ],
    });
  }, [finish]);

  const answer = useCallback(
    (direction: Direction | null, method?: InputMethod) => {
      if (finished.current) return;
      const target = currentRef.current;
      if (!target) return;
      currentRef.current = null;
      if (method) inputs.current.add(method);
      const elapsed = Math.max(0, monotonicNow() - shownAt.current);
      // Use the monotonic deadline even if the browser delays the timeout callback.
      const timedOut = direction === null || elapsed >= TIMEOUT_MS;
      const reaction = timedOut ? TIMEOUT_MS : elapsed;
      const correct = !timedOut && direction === target;
      stats.current.scoreTime += cpmScoringTime(reaction, correct);
      if (timedOut) {
        stats.current.timeouts += 1;
      } else if (correct) {
        stats.current.correct += 1;
        stats.current.rtSumCorrect += reaction;
      } else {
        stats.current.wrong += 1;
      }
      setFeedback(correct ? 'hit' : 'miss');
      sound[correct ? 'hit' : 'miss']();
      setStimulus(null);
      setAnswered((count) => count + 1);
      setPhase('between');
      setHud({
        scoreLabel: 'CPM',
        scoreValue: String(stats.current.correct),
        statusKey: 'game.choice.label',
        trialIndex: Math.min(stats.current.correct + stats.current.wrong + stats.current.timeouts + 1, total),
        trialTotal: total,
        progress: (stats.current.correct + stats.current.wrong + stats.current.timeouts) / total,
      });
    },
    [setHud, sound, total],
  );
  answerRef.current = answer;

  useEffect(() => {
    if (finished.current) return;
    if (phase === 'waiting') {
      const id = window.setTimeout(() => {
        const direction = pick(DIRECTIONS);
        currentRef.current = direction;
        shownAt.current = monotonicNow();
        setStimulus(direction);
        setPhase('stimulus');
      }, randomInt(500, 1300));
      return () => window.clearTimeout(id);
    }
    if (phase === 'stimulus') {
      const id = window.setTimeout(() => answerRef.current(null), TIMEOUT_MS);
      return () => window.clearTimeout(id);
    }
    const id = window.setTimeout(() => {
      setFeedback(null);
      if (stats.current.correct + stats.current.wrong + stats.current.timeouts >= total) {
        complete();
      } else {
        setPhase('waiting');
      }
    }, 350);
    return () => window.clearTimeout(id);
  }, [phase, complete, total]);

  useEffect(() => {
    setHud({
      scoreLabel: 'CPM',
      scoreValue: String(stats.current.correct),
      statusKey: 'game.choice.label',
      trialIndex: Math.min(answered + 1, total),
      trialTotal: total,
      progress: answered / total,
    });
  }, [answered, setHud, total]);

  useGlobalKeydown((event) => {
    if (event.repeat) return;
    const direction = KEY_MAP[event.code];
    if (direction) {
      answer(direction, 'keyboard');
      return true;
    }
    return false;
  });

  const StimulusIcon = stimulus ? ICONS[stimulus] : null;
  const meanCorrect =
    stats.current.correct > 0 ? stats.current.rtSumCorrect / stats.current.correct : 0;

  return (
    <div className="flex min-h-[330px] flex-col items-center justify-center gap-4 select-none">
      <div
        className="grid h-28 w-28 place-items-center rounded-2xl border border-line"
        style={{ backgroundColor: 'var(--c-bg)' }}
        aria-live="polite"
        data-testid="choice-stimulus"
        aria-label={stimulus ? t(directionKey(stimulus)) : t('game.choice.wait')}
      >
        {StimulusIcon ? (
          <StimulusIcon size={56} style={{ color: 'var(--c-accent)' }} aria-hidden="true" />
        ) : (
          <span
            className={cn('h-3 w-3 rounded-full', phase === 'waiting' && 'animate-pulse-soft')}
            style={{ backgroundColor: 'var(--c-muted)' }}
            aria-hidden="true"
          />
        )}
      </div>
      <p className="text-sm text-muted">
        {stimulus ? t('game.choice.label') : t('game.choice.wait')}
      </p>
      <div className="grid w-full max-w-xs grid-cols-2 gap-2">
        {DIRECTIONS.map((direction) => {
          const Icon = ICONS[direction];
          return (
            <button
              key={direction}
              type="button"
              aria-label={t(directionKey(direction))}
              disabled={stimulus === null}
              onPointerDown={(event) => {
                event.preventDefault();
                if (event.button !== 0 && event.pointerType === 'mouse') return;
                answer(direction, inputMethodFromPointer(event.pointerType));
              }}
              onClick={(event) => { if (event.detail === 0) answer(direction, 'keyboard'); }}
              className="flex h-16 items-center justify-center rounded-control border border-line bg-surface text-ink transition-colors hover:border-accent disabled:opacity-40"
            >
              <Icon size={26} aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <div className="flex h-5 items-center gap-3 text-xs" aria-live="polite">
        {feedback === 'hit' ? (
          <span style={{ color: 'var(--c-success)' }}>
            {t('game.choice.correct')} · {t('game.choice.avg', { ms: Math.round(meanCorrect) })}
          </span>
        ) : null}
        {feedback === 'miss' ? (
          <span style={{ color: 'var(--c-danger)' }}>{t('game.choice.wrong')}</span>
        ) : null}
        <span className="text-muted">
          {answered}/{total}
        </span>
      </div>
    </div>
  );
}
