import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameRuntimeProps } from '@/games/registry';
import { settingNumber } from '@/games/registry';
import { inputMethodFromPointer, InputTracker } from '@/core/input/device';
import { monotonicNow } from '@/core/timing/clock';
import { throughput } from '@/core/scoring/stats';
import type { InputMethod } from '@/core/types';
import { pick, randomInt } from '@/games/shared/gameUtils';
import { ShapeGlyph, type ShapeKind } from '@/games/shared/ShapeGlyph';
import { cn } from '@/utils/cn';

const KINDS: ShapeKind[] = ['circle', 'square', 'triangle', 'diamond', 'hex', 'star'];

interface SearchPuzzle {
  cells: ShapeKind[];
  oddIndex: number;
}

function makePuzzle(cellCount: number): SearchPuzzle {
  const majority = pick(KINDS);
  let odd = pick(KINDS);
  while (odd === majority) odd = pick(KINDS);
  const oddIndex = randomInt(0, cellCount - 1);
  const cells = Array.from({ length: cellCount }, (_, index) =>
    index === oddIndex ? odd : majority,
  );
  return { cells, oddIndex };
}

export default function VisualSearch({ settings, finish, setHud, sound, t }: GameRuntimeProps) {
  const rounds = settingNumber(settings, 'rounds', 10);
  const grid = settingNumber(settings, 'grid', 5);
  const cellCount = grid * grid;
  const [round, setRound] = useState(0);
  const [puzzle, setPuzzle] = useState<SearchPuzzle>(() => makePuzzle(cellCount));
  const [wrongIndex, setWrongIndex] = useState<number | null>(null);
  const shownAt = useRef(monotonicNow());
  const stats = useRef({ correct: 0, wrong: 0, sumRt: 0 });
  const waiting = useRef(false);
  const finished = useRef(false);
  const inputs = useRef(new InputTracker());
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (round === 0) return;
    setPuzzle(makePuzzle(cellCount));
    setWrongIndex(null);
    shownAt.current = monotonicNow();
    waiting.current = false;
    setHud({
      scoreLabel: 'CPM',
      scoreValue: String(stats.current.correct),
      statusKey: 'game.search.label',
      trialIndex: round + 1,
      trialTotal: rounds,
      progress: round / rounds,
    });
  }, [round, cellCount, rounds, setHud]);

  useEffect(() => {
    setHud({
      scoreLabel: 'CPM',
      scoreValue: '0',
      statusKey: 'game.search.label',
      trialIndex: 1,
      trialTotal: rounds,
      progress: 0,
    });
    const pending = timers.current;
    return () => pending.forEach((id) => window.clearTimeout(id));
  }, [rounds, setHud]);

  const complete = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const { correct, wrong, sumRt } = stats.current;
    const answered = correct + wrong;
    finish({
      score: throughput(correct, sumRt),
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

  const select = (index: number, method: InputMethod) => {
    if (waiting.current || finished.current) return;
    const rt = monotonicNow() - shownAt.current;
    stats.current.sumRt += rt;
    if (index === puzzle.oddIndex) {
      waiting.current = true;
      inputs.current.add(method);
      stats.current.correct += 1;
      sound.hit();
      setHud({
        scoreLabel: 'CPM',
        scoreValue: String(stats.current.correct),
        statusKey: 'game.search.correct',
        trialIndex: Math.min(round + 1, rounds),
        trialTotal: rounds,
      });
      timers.current.push(
        window.setTimeout(() => {
          if (round + 1 >= rounds) complete();
          else setRound((value) => value + 1);
        }, 320),
      );
    } else {
      stats.current.wrong += 1;
      setWrongIndex(index);
      sound.miss();
      setHud({
        scoreLabel: 'CPM',
        scoreValue: String(stats.current.correct),
        statusKey: 'game.search.wrong',
      });
      timers.current.push(window.setTimeout(() => setWrongIndex(null), 240));
    }
  };

  return (
    <div className="flex min-h-[340px] select-none flex-col items-center justify-center gap-3">
      <div
        className="grid gap-1.5"
        style={{
          gridTemplateColumns: `repeat(${grid}, minmax(0, 1fr))`,
          width: 'min(100%, 420px)',
        }}
      >
        {puzzle.cells.map((kind, index) => (
          <button
            key={`${round}-${index}`}
            type="button"
            aria-label={`${t('game.search.label')} ${index + 1}`}
            onPointerDown={(event) => {
              event.preventDefault();
              if (event.button !== 0 && event.pointerType === 'mouse') return;
              select(index, inputMethodFromPointer(event.pointerType));
            }}
            className={cn(
              'flex aspect-square items-center justify-center rounded-lg border transition-colors duration-100',
              wrongIndex === index ? 'border-danger' : 'border-line',
            )}
            style={{
              backgroundColor:
                wrongIndex === index
                  ? 'color-mix(in srgb, var(--c-danger) 18%, var(--c-card))'
                  : 'var(--c-bg)',
            }}
          >
            <ShapeGlyph kind={kind} color={wrongIndex === index ? 'var(--c-danger)' : 'var(--c-accent)'} size={24} />
          </button>
        ))}
      </div>
      <div className="h-5 text-xs" aria-live="polite">
        {wrongIndex !== null ? (
          <span style={{ color: 'var(--c-danger)' }}>{t('game.search.wrong')}</span>
        ) : (
          <span className="text-muted">
            {t('play.trial')} {Math.min(round + 1, rounds)}/{rounds}
          </span>
        )}
      </div>
    </div>
  );
}
