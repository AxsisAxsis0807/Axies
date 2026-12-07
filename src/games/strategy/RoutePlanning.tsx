import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameRuntimeProps } from '@/games/registry';
import { settingNumber } from '@/games/registry';
import { inputMethodFromPointer, InputTracker } from '@/core/input/device';
import { monotonicNow } from '@/core/timing/clock';
import { cpmScoringTime, throughput } from '@/core/scoring/stats';
import type { InputMethod } from '@/core/types';
import { randomInt } from '@/games/shared/gameUtils';
import { cn } from '@/utils/cn';

interface Route {
  id: string;
  segments: number[];
  total: number;
}

interface Puzzle {
  routes: Route[];
  answerId: string;
}

function makePuzzle(): Puzzle {
  let routes: Route[] = [];
  for (let attempt = 0; attempt < 60; attempt += 1) {
    routes = ['a', 'b', 'c'].map((id) => {
      const segments = [
        randomInt(4, 28) * 10,
        randomInt(4, 28) * 10,
        randomInt(4, 28) * 10,
      ];
      return { id, segments, total: segments.reduce((sum, value) => sum + value, 0) };
    });
    if (new Set(routes.map((route) => route.total)).size === 3) break;
  }
  const answer = [...routes].sort((a, b) => a.total - b.total)[0] as Route;
  return { routes, answerId: answer.id };
}

export default function RoutePlanning({ settings, finish, setHud, sound, t }: GameRuntimeProps) {
  const total = settingNumber(settings, 'puzzles', 8);
  const [round, setRound] = useState(0);
  const [puzzle, setPuzzle] = useState<Puzzle>(() => makePuzzle());
  const [feedback, setFeedback] = useState<'hit' | 'miss' | null>(null);
  const shownAt = useRef(monotonicNow());
  const stats = useRef({ correct: 0, wrong: 0, scoreTime: 0, sumRt: 0 });
  const waiting = useRef(false);
  const finished = useRef(false);
  const inputs = useRef(new InputTracker());
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (round === 0) return;
    setPuzzle(makePuzzle());
    setFeedback(null);
    shownAt.current = monotonicNow();
    waiting.current = false;
    setHud({
      scoreLabel: 'CPM',
      scoreValue: String(stats.current.correct),
      statusKey: 'game.route.label',
      trialIndex: round + 1,
      trialTotal: total,
      progress: round / total,
    });
  }, [round, setHud, total]);

  useEffect(() => {
    setHud({
      scoreLabel: 'CPM',
      scoreValue: '0',
      statusKey: 'game.route.label',
      trialIndex: 1,
      trialTotal: total,
      progress: 0,
    });
    const pending = timers.current;
    return () => pending.forEach((id) => window.clearTimeout(id));
  }, [setHud, total]);

  const complete = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const { correct, wrong, sumRt } = stats.current;
    const answered = correct + wrong;
    finish({
      score: throughput(correct, stats.current.scoreTime),
      unit: 'cpm',
      lowerIsBetter: false,
      validTrials: correct,
      invalidTrials: wrong,
      inputMethod: inputs.current.primary(),
      metrics: [
        { key: 'correct', labelKey: 'metric.correct', value: correct, unit: 'count' },
        { key: 'misses', labelKey: 'metric.misses', value: wrong, unit: 'count' },
        {
          key: 'accuracy',
          labelKey: 'metric.accuracy',
          value: answered > 0 ? (correct / answered) * 100 : 0,
          unit: '%',
        },
        {
          key: 'avg',
          labelKey: 'result.average',
          value: answered > 0 ? sumRt / answered : 0,
          unit: 'ms',
        },
      ],
    });
  }, [finish]);

  const choose = (route: Route, method: InputMethod) => {
    if (waiting.current || finished.current) return;
    waiting.current = true;
    inputs.current.add(method);
    const rt = monotonicNow() - shownAt.current;
    stats.current.sumRt += rt;
    const correct = route.id === puzzle.answerId;
    stats.current.scoreTime += cpmScoringTime(rt, correct);
    if (correct) {
      stats.current.correct += 1;
      sound.hit();
    } else {
      stats.current.wrong += 1;
      sound.miss();
    }
    setFeedback(correct ? 'hit' : 'miss');
    setHud({
      scoreLabel: 'CPM',
      scoreValue: String(stats.current.correct),
      statusKey: 'game.route.label',
      trialIndex: Math.min(round + 1, total),
      trialTotal: total,
    });
    timers.current.push(
      window.setTimeout(() => {
        if (round + 1 >= total) complete();
        else setRound((value) => value + 1);
      }, 420),
    );
  };

  return (
    <div className="flex min-h-[340px] select-none flex-col items-center justify-center gap-4">
      <p className="text-sm text-muted">{t('game.route.instruction')}</p>
      <div data-testid="route-options" data-round={round + 1} className="grid w-full max-w-xl gap-2">
        {puzzle.routes.map((route) => (
          <button
            key={route.id}
            type="button"
            onPointerDown={(event) => {
              event.preventDefault();
              if (event.button !== 0 && event.pointerType === 'mouse') return;
              choose(route, inputMethodFromPointer(event.pointerType));
            }}
            className={cn(
              'flex items-center gap-1 rounded-control border border-line bg-surface p-2 text-left transition-colors hover:border-accent',
            )}
            aria-label={`${t('game.route.label')} ${route.id.toUpperCase()}`}
          >
            <span className="w-6 shrink-0 text-center text-xs font-semibold text-muted">
              {route.id.toUpperCase()}
            </span>
            <span className="flex flex-1 items-center gap-1">
              {route.segments.map((segment, index) => (
                <span key={`${route.id}-${index}`} className="flex flex-1 items-center gap-1">
                  <span
                    className="flex h-11 flex-1 items-center justify-center rounded-md border border-line text-xs font-medium tabular"
                    style={{ backgroundColor: 'var(--c-card)' }}
                  >
                    {segment}
                  </span>
                  {index < route.segments.length - 1 ? (
                    <span className="text-xs text-muted" aria-hidden="true">
                      +
                    </span>
                  ) : null}
                </span>
              ))}
            </span>
          </button>
        ))}
      </div>
      <div className="h-5 text-xs" aria-live="polite">
        {feedback === 'hit' ? (
          <span style={{ color: 'var(--c-success)' }}>{t('game.route.correct')}</span>
        ) : feedback === 'miss' ? (
          <span style={{ color: 'var(--c-danger)' }}>{t('game.route.wrong')}</span>
        ) : (
          <span className="text-muted">
            {t('play.trial')} {Math.min(round + 1, total)}/{total}
          </span>
        )}
      </div>
    </div>
  );
}
