import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameRuntimeProps } from '@/games/registry';
import { settingNumber } from '@/games/registry';
import { inputMethodFromPointer, InputTracker } from '@/core/input/device';
import { monotonicNow } from '@/core/timing/clock';
import { cpmScoringTime, throughput } from '@/core/scoring/stats';
import type { InputMethod } from '@/core/types';
import { pick, randomInt, shuffle } from '@/games/shared/gameUtils';
import { SHAPE_COLORS, ShapeGlyph, type ShapeKind } from '@/games/shared/ShapeGlyph';
import { cn } from '@/utils/cn';

const KINDS: ShapeKind[] = ['circle', 'square', 'triangle', 'diamond', 'hex', 'star'];
const ROTATIONS = [0, 45, 90, 135];

interface ShapeSpec {
  kind: ShapeKind;
  color: string;
  rotation: number;
}

interface Option {
  id: string;
  shapes: ShapeSpec[];
  correct: boolean;
}

interface MatchPuzzle {
  target: ShapeSpec[];
  options: Option[];
}

function makeShape(): ShapeSpec {
  return { kind: pick(KINDS), color: pick(SHAPE_COLORS), rotation: pick(ROTATIONS) };
}

function mutate(spec: ShapeSpec): ShapeSpec {
  switch (randomInt(0, 2)) {
    case 0: {
      let kind = pick(KINDS);
      while (kind === spec.kind) kind = pick(KINDS);
      return { ...spec, kind };
    }
    case 1: {
      let color = pick(SHAPE_COLORS);
      while (color === spec.color) color = pick(SHAPE_COLORS);
      return { ...spec, color };
    }
    default: {
      let rotation = pick(ROTATIONS);
      while (rotation === spec.rotation) rotation = pick(ROTATIONS);
      return { ...spec, rotation };
    }
  }
}

function makePuzzle(): MatchPuzzle {
  const count = randomInt(2, 3);
  const target = Array.from({ length: count }, () => makeShape());
  const options: Option[] = [{ id: 'correct', shapes: target.map((shape) => ({ ...shape })), correct: true }];
  const seen = new Set([JSON.stringify(target)]);
  while (options.length < 4) {
    const index = randomInt(0, target.length - 1);
    const mutated = target.map((shape, shapeIndex) =>
      shapeIndex === index ? mutate(shape) : { ...shape },
    );
    const key = JSON.stringify(mutated);
    if (seen.has(key)) continue;
    seen.add(key);
    options.push({ id: `option-${options.length}`, shapes: mutated, correct: false });
  }
  return { target, options: shuffle(options) };
}

function ShapeRow({ shapes, size = 26 }: { shapes: ShapeSpec[]; size?: number }) {
  return (
    <span className="flex items-center justify-center gap-2">
      {shapes.map((shape, index) => (
        <ShapeGlyph
          key={index}
          kind={shape.kind}
          color={shape.color}
          rotation={shape.rotation}
          size={size}
        />
      ))}
    </span>
  );
}

export default function ShapeMatching({ settings, finish, setHud, sound, t }: GameRuntimeProps) {
  const rounds = settingNumber(settings, 'rounds', 8);
  const [round, setRound] = useState(0);
  const [puzzle, setPuzzle] = useState<MatchPuzzle>(() => makePuzzle());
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
      statusKey: 'game.shape.label',
      trialIndex: round + 1,
      trialTotal: rounds,
      progress: round / rounds,
    });
  }, [round, rounds, setHud]);

  useEffect(() => {
    setHud({
      scoreLabel: 'CPM',
      scoreValue: '0',
      statusKey: 'game.shape.label',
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

  const select = (option: Option, method: InputMethod) => {
    if (waiting.current || finished.current) return;
    waiting.current = true;
    inputs.current.add(method);
    const rt = monotonicNow() - shownAt.current;
    stats.current.sumRt += rt;
    stats.current.scoreTime += cpmScoringTime(rt, option.correct);
    if (option.correct) {
      stats.current.correct += 1;
      sound.hit();
    } else {
      stats.current.wrong += 1;
      sound.miss();
    }
    setFeedback(option.correct ? 'hit' : 'miss');
    timers.current.push(
      window.setTimeout(() => {
        if (round + 1 >= rounds) complete();
        else setRound((value) => value + 1);
      }, 380),
    );
  };

  return (
    <div className="flex min-h-[340px] select-none flex-col items-center justify-center gap-5">
      <div data-testid="shape-target" className="rounded-xl border border-line px-6 py-4" style={{ backgroundColor: 'var(--c-bg)' }}>
        <ShapeRow shapes={puzzle.target} size={30} />
      </div>
      <div data-testid="shape-options" data-round={round + 1} className="grid w-full max-w-md grid-cols-2 gap-2">
        {puzzle.options.map((option) => (
          <button
            key={option.id}
            type="button"
            onPointerDown={(event) => {
              event.preventDefault();
              if (event.button !== 0 && event.pointerType === 'mouse') return;
              select(option, inputMethodFromPointer(event.pointerType));
            }}
            className={cn(
              'flex h-20 items-center justify-center rounded-control border border-line bg-surface transition-colors hover:border-accent',
            )}
            aria-label={t('game.shape.label')}
          >
            <ShapeRow shapes={option.shapes} />
          </button>
        ))}
      </div>
      <div className="h-5 text-xs" aria-live="polite">
        {feedback === 'hit' ? (
          <span style={{ color: 'var(--c-success)' }}>{t('game.shape.correct')}</span>
        ) : feedback === 'miss' ? (
          <span style={{ color: 'var(--c-danger)' }}>{t('game.shape.wrong')}</span>
        ) : (
          <span className="text-muted">
            {t('play.trial')} {Math.min(round + 1, rounds)}/{rounds}
          </span>
        )}
      </div>
    </div>
  );
}
