import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, type LucideIcon } from 'lucide-react';
import type { GameRuntimeProps } from '@/games/registry';
import { settingNumber } from '@/games/registry';
import { inputMethodFromPointer, InputTracker } from '@/core/input/device';
import { monotonicNow } from '@/core/timing/clock';
import { cpmScoringTime, throughput } from '@/core/scoring/stats';
import type { InputMethod } from '@/core/types';
import { pick, useGlobalKeydown } from '@/games/shared/gameUtils';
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

function makeSequence(length: number): Direction[] {
  return Array.from({ length }, () => pick(DIRECTIONS));
}

export default function CommandInput({ settings, finish, setHud, sound, t }: GameRuntimeProps) {
  const total = settingNumber(settings, 'rounds', 8);
  const length = settingNumber(settings, 'sequence', 4);
  const [round, setRound] = useState(0);
  const [sequence, setSequence] = useState<Direction[]>(() => makeSequence(length));
  const [position, setPosition] = useState(0);
  const [failed, setFailed] = useState(false);
  const [feedback, setFeedback] = useState<'hit' | 'miss' | null>(null);
  const shownAt = useRef(monotonicNow());
  const stats = useRef({ correct: 0, failed: 0, scoreTime: 0, sumRt: 0 });
  const waiting = useRef(false);
  const finished = useRef(false);
  const inputs = useRef(new InputTracker());
  const timers = useRef<number[]>([]);
  const positionRef = useRef(0);

  useEffect(() => {
    if (round === 0) return;
    positionRef.current = 0;
    shownAt.current = monotonicNow();
    setSequence(makeSequence(length));
    setPosition(0);
    setFailed(false);
    setFeedback(null);
    waiting.current = false;
    setHud({
      scoreLabel: 'CPM',
      scoreValue: String(stats.current.correct),
      statusKey: 'game.command.label',
      trialIndex: round + 1,
      trialTotal: total,
      progress: round / total,
    });
  }, [round, length, total, setHud]);

  useEffect(() => {
    setHud({
      scoreLabel: 'CPM',
      scoreValue: '0',
      statusKey: 'game.command.label',
      trialIndex: 1,
      trialTotal: total,
      progress: 0,
    });
    const pending = timers.current;
    return () => pending.forEach((id) => window.clearTimeout(id));
  }, [setHud, total]);

  const completeRun = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const { correct, failed, sumRt } = stats.current;
    const answered = correct + failed;
    finish({
      score: throughput(correct, stats.current.scoreTime),
      unit: 'cpm',
      lowerIsBetter: false,
      validTrials: correct,
      invalidTrials: failed,
      inputMethod: inputs.current.primary(),
      metrics: [
        { key: 'correct', labelKey: 'metric.correct', value: correct, unit: 'count' },
        { key: 'misses', labelKey: 'metric.misses', value: failed, unit: 'count' },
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

  const advance = (correct: boolean) => {
    const rt = monotonicNow() - shownAt.current;
    stats.current.sumRt += rt;
    stats.current.scoreTime += cpmScoringTime(rt, correct);
    if (correct) stats.current.correct += 1;
    else stats.current.failed += 1;
    setFeedback(correct ? 'hit' : 'miss');
    const id = window.setTimeout(() => {
      if (round + 1 >= total) completeRun();
      else setRound((value) => value + 1);
    }, correct ? 320 : 520);
    timers.current.push(id);
  };

  const input = (direction: Direction, method: InputMethod) => {
    if (finished.current || waiting.current) return;
    inputs.current.add(method);
    if (failed) return;
    const currentPosition = positionRef.current;
    const expected = sequence[currentPosition];
    if (direction !== expected) {
      waiting.current = true;
      setFailed(true);
      sound.miss();
      advance(false);
      return;
    }
    sound.hit();
    if (currentPosition + 1 >= sequence.length) {
      waiting.current = true;
      advance(true);
    } else {
      positionRef.current = currentPosition + 1;
      setPosition(positionRef.current);
    }
  };

  useGlobalKeydown((event) => {
    if (event.repeat) return;
    const direction = KEY_MAP[event.code];
    if (direction) {
      input(direction, 'keyboard');
      return true;
    }
    return false;
  });

  return (
    <div className="flex min-h-[340px] select-none flex-col items-center justify-center gap-5">
      <div className="flex flex-wrap items-center justify-center gap-2" data-testid="command-sequence" data-round={round + 1}>
        {sequence.map((direction, index) => {
          const Icon = ICONS[direction];
          const state =
            index < position ? 'done' : index === position && !failed ? 'current' : 'pending';
          return (
            <div
              key={`${round}-${index}`}
              className={cn(
                'flex h-12 w-12 items-center justify-center rounded-lg border',
                state === 'current'
                  ? 'border-accent'
                  : state === 'done'
                    ? 'border-success'
                    : 'border-line',
              )}
              style={{
                backgroundColor:
                  state === 'done'
                    ? 'color-mix(in srgb, var(--c-success) 18%, var(--c-card))'
                    : state === 'current'
                      ? 'color-mix(in srgb, var(--c-accent) 14%, var(--c-card))'
                      : 'var(--c-bg)',
                color:
                  state === 'done'
                    ? 'var(--c-success)'
                    : state === 'current'
                      ? 'var(--c-accent)'
                      : 'var(--c-muted)',
              }}
              aria-label={t(`direction.${direction}`)}
            >
              <Icon size={22} aria-hidden="true" />
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-2" aria-label={t('game.command.label')}>
        <span />
        <PadButton direction="up" label={t('direction.up')} onInput={input} />
        <span />
        <PadButton direction="left" label={t('direction.left')} onInput={input} />
        <PadButton direction="down" label={t('direction.down')} onInput={input} />
        <PadButton direction="right" label={t('direction.right')} onInput={input} />
      </div>

      <div className="h-5 text-xs" aria-live="polite">
        {feedback === 'hit' ? (
          <span style={{ color: 'var(--c-success)' }}>{t('game.command.complete')}</span>
        ) : feedback === 'miss' ? (
          <span style={{ color: 'var(--c-danger)' }}>{t('game.command.failed')}</span>
        ) : (
          <span className="text-muted">
            {t('play.trial')} {Math.min(round + 1, total)}/{total}
          </span>
        )}
      </div>
    </div>
  );
}

function PadButton({
  direction,
  label,
  onInput,
}: {
  direction: Direction;
  label: string;
  onInput: (direction: Direction, method: InputMethod) => void;
}) {
  const Icon = ICONS[direction];
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(event) => {
        event.preventDefault();
        if (event.button !== 0 && event.pointerType === 'mouse') return;
        onInput(direction, inputMethodFromPointer(event.pointerType));
      }}
      className="flex h-14 w-14 touch-manipulation items-center justify-center rounded-control border border-line bg-surface text-ink hover:border-accent"
    >
      <Icon size={22} aria-hidden="true" />
    </button>
  );
}
