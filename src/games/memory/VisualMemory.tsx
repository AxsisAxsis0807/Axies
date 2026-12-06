import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameRuntimeProps } from '@/games/registry';
import { settingNumber } from '@/games/registry';
import type { InputMethod } from '@/core/types';
import { inputMethodFromPointer } from '@/core/input/device';
import { cn } from '@/utils/cn';

function pickCells(count: number, total: number): number[] {
  const pool = Array.from({ length: total }, (_, index) => index);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = pool[i] as number;
    pool[i] = pool[j] as number;
    pool[j] = temp;
  }
  return pool.slice(0, count).sort((a, b) => a - b);
}

export default function VisualMemory({ settings, finish, setHud, sound, t }: GameRuntimeProps) {
  const rounds = settingNumber(settings, 'rounds', 6);
  const grid = settingNumber(settings, 'grid', 4);
  const cellCount = grid * grid;
  const [round, setRound] = useState(0);
  const [pattern, setPattern] = useState<number[]>([]);
  const [phase, setPhase] = useState<'show' | 'recall'>('show');
  const [lit, setLit] = useState<number | null>(null);
  const [chosen, setChosen] = useState<number[]>([]);
  const [wrongCell, setWrongCell] = useState<number | null>(null);
  const [lastMiss, setLastMiss] = useState(false);
  const inputs = useRef(new Set<InputMethod>());
  const hits = useRef(0);
  const misses = useRef(0);
  const patternTotal = useRef(new Map<number, number>());
  const chosenRef = useRef<number[]>([]);
  const roundDone = useRef(false);
  const finished = useRef(false);
  const timers = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  const finishRun = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    clearTimers();
    const total = [...patternTotal.current.values()].reduce((sum, value) => sum + value, 0);
    finish({
      score: hits.current,
      unit: 'pts',
      lowerIsBetter: false,
      inputMethod: inputs.current.size > 1 ? 'mixed' : [...inputs.current][0],
      validTrials: hits.current,
      invalidTrials: misses.current,
      metrics: [
        { key: 'correct', labelKey: 'metric.correct', value: hits.current, unit: 'count' },
        { key: 'misses', labelKey: 'metric.misses', value: misses.current, unit: 'count' },
        {
          key: 'accuracy',
          labelKey: 'metric.accuracy',
          value: total > 0 ? (hits.current / total) * 100 : 0,
          unit: '%',
        },
      ],
    });
  }, [clearTimers, finish]);

  useEffect(() => {
    if (finished.current) return;
    clearTimers();
    const length = Math.min(cellCount - 1, 3 + Math.floor(round / 2));
    const cells = pickCells(length, cellCount);
    setPattern(cells);
    setPhase('show');
    setLit(null);
    chosenRef.current = [];
    roundDone.current = false;
    setChosen([]);
    setWrongCell(null);
    setLastMiss(false);
    patternTotal.current.set(round, length);

    cells.forEach((cell, index) => {
      timers.current.push(
        window.setTimeout(() => {
          setLit(cell);
          sound.cue('ready');
        }, 500 + index * 480),
      );
      timers.current.push(
        window.setTimeout(() => setLit(null), 500 + index * 480 + 330),
      );
    });
    timers.current.push(
      window.setTimeout(
        () => {
          setLit(null);
          setPhase('recall');
        },
        500 + cells.length * 480 + 150,
      ),
    );

    setHud({
      scoreLabel: 'PTS',
      scoreValue: String(hits.current),
      statusKey: 'game.memory.show',
      trialIndex: round + 1,
      trialTotal: rounds,
      progress: round / rounds,
      detail: `${round + 1}/${rounds}`,
    });

    return clearTimers;
  }, [round, cellCount, clearTimers, rounds, setHud, sound]);

  const selectCell = (cell: number, method: InputMethod) => {
    if (phase !== 'recall' || finished.current || roundDone.current) return;
    if (chosenRef.current.includes(cell)) return;
    inputs.current.add(method);
    if (pattern.includes(cell)) {
      const next = [...chosenRef.current, cell];
      chosenRef.current = next;
      setChosen(next);
      hits.current += 1;
      sound.hit();
      if (next.length >= pattern.length) {
        roundDone.current = true;
        timers.current.push(
          window.setTimeout(() => {
            if (round + 1 >= rounds) finishRun();
            else setRound((value) => value + 1);
          }, 380),
        );
      }
    } else {
      misses.current += 1;
      setWrongCell(cell);
      setLastMiss(true);
      sound.miss();
      timers.current.push(window.setTimeout(() => setWrongCell(null), 220));
    }
    setHud({
      scoreLabel: 'PTS',
      scoreValue: String(hits.current),
      statusKey: 'game.memory.recall',
      trialIndex: round + 1,
      trialTotal: rounds,
      progress: (round + chosenRef.current.length / Math.max(1, pattern.length)) / rounds,
      detail: `${round + 1}/${rounds}`,
    });
  };

  return (
    <div className="flex min-h-[340px] select-none flex-col items-center justify-center gap-4">
      <div className="flex items-center gap-3 text-sm">
        <span className="font-medium" style={{ color: phase === 'show' ? 'var(--c-accent)' : 'var(--c-muted)' }}>
          {t('game.memory.show')}
        </span>
        <span className="text-muted" aria-hidden="true">
          →
        </span>
        <span className="font-medium" style={{ color: phase === 'recall' ? 'var(--c-accent)' : 'var(--c-muted)' }}>
          {t('game.memory.recall')}
        </span>
      </div>

      <div
        data-testid="memory-grid" data-round={round + 1}
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${grid}, minmax(0, 1fr))`, width: 'min(100%, 360px)' }}
      >
        {Array.from({ length: cellCount }, (_, cell) => {
          const isLit = lit === cell;
          const isChosen = chosen.includes(cell);
          const isWrong = wrongCell === cell;
          return (
            <button
              key={cell}
              type="button"
              disabled={phase !== 'recall'}
              onPointerDown={(event) => {
                if (event.button !== 0 && event.pointerType === 'mouse') return;
                selectCell(cell, inputMethodFromPointer(event.pointerType));
              }}
              onClick={(event) => { if (event.detail === 0) selectCell(cell, 'keyboard'); }}
              aria-label={`${t('game.memory.recall')} ${cell + 1}`}
              className={cn(
                'aspect-square rounded-lg border transition-colors duration-100 disabled:cursor-default',
                isWrong ? 'border-danger' : isChosen ? 'border-success' : 'border-line',
              )}
              style={{
                backgroundColor: isLit
                  ? 'var(--c-accent)'
                  : isChosen
                    ? 'color-mix(in srgb, var(--c-success) 24%, var(--c-card))'
                    : isWrong
                      ? 'color-mix(in srgb, var(--c-danger) 24%, var(--c-card))'
                      : 'var(--c-bg)',
                transform: isLit ? 'scale(0.94)' : undefined,
              }}
            />
          );
        })}
      </div>

      <div className="h-5 text-xs" aria-live="polite">
        {lastMiss ? (
          <span style={{ color: 'var(--c-danger)' }}>{t('game.memory.miss')}</span>
        ) : (
          <span className="text-muted tabular">
            {chosen.length}/{pattern.length}
          </span>
        )}
      </div>
    </div>
  );
}
