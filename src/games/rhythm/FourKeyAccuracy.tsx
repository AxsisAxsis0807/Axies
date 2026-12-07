import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameRuntimeProps } from '@/games/registry';
import { settingNumber } from '@/games/registry';
import { useAppData } from '@/core/storage/AppDataContext';
import { inputMethodFromPointer, keyLabel, normalizeKeyCode } from '@/core/input/device';
import type { InputMethod, RecordedInputMethod } from '@/core/types';
import { roundTo } from '@/core/scoring/stats';
import { monotonicNow, startRafLoop } from '@/core/timing/clock';
import { useGlobalKeydown } from '@/games/shared/gameUtils';
import { cn } from '@/utils/cn';

const HIT_WINDOW_MS = 180;
const APPROACH_MS = 1100;
const PLAYFIELD_HEIGHT = 300;
const PLAYFIELD_BORDER = 1;
const LINE_BOTTOM = 30;
const LINE_HEIGHT = 2;
const NOTE_HEIGHT = 12;
const NOTE_COUNT = 24;

interface ChartNote {
  id: string;
  time: number;
  lane: number;
  hit: boolean;
  missed: boolean;
}

function buildChart(bpm: number, chords: boolean, startAt: number): ChartNote[] {
  const interval = 60000 / bpm;
  const notes: ChartNote[] = [];
  for (let index = 0; index < NOTE_COUNT; index += 1) {
    const time = startAt + 1600 + index * interval;
    const lane = Math.floor(Math.random() * 4);
    notes.push({ id: `n${index}`, time, lane, hit: false, missed: false });
    if (chords && index % 4 === 3) {
      // Sample uniformly from the other three lanes without a retry loop.
      const offset = Math.floor(Math.random() * 3);
      const second = offset >= lane ? offset + 1 : offset;
      notes.push({ id: `n${index}b`, time, lane: second, hit: false, missed: false });
    }
  }
  return notes;
}

export default function FourKeyAccuracy({ settings, finish, setHud, sound, t }: GameRuntimeProps) {
  const bpm = settingNumber(settings, 'bpm', 120);
  const mode = settings.mode === 'chords' ? 'chords' : 'notes';
  const { settings: appSettings } = useAppData();
  const keybinds = appSettings.keybinds;
  const [startAt] = useState(() => monotonicNow());
  const [notes] = useState<ChartNote[]>(() => buildChart(bpm, mode === 'chords', startAt));
  const noteEls = useRef(new Map<string, HTMLDivElement>());
  const inputs = useRef(new Set<InputMethod>());
  const hitsRef = useRef(0);
  const wrongPressesRef = useRef(0);
  const finishedRef = useRef(false);
  const [hits, setHits] = useState(0);
  const [flashLane, setFlashLane] = useState<number | null>(null);
  const flashTimer = useRef<number | null>(null);

  const totalNotes = notes.length;
  const lastNoteTime = notes.reduce((latest, note) => Math.max(latest, note.time), startAt);
  const endAt = lastNoteTime + HIT_WINDOW_MS + 420;

  const complete = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    // At completion, every unhit note is a miss regardless of render-frame availability.
    const missed = totalNotes - hitsRef.current;
    const denominator = totalNotes + wrongPressesRef.current;
    const accuracy = denominator > 0 ? (hitsRef.current / denominator) * 100 : 0;
    finish({
      score: roundTo(accuracy, 1),
      unit: '%',
      lowerIsBetter: false,
      inputMethod: inputs.current.size > 1 ? 'mixed' : ([...inputs.current][0] as RecordedInputMethod | undefined),
      validTrials: hitsRef.current,
      invalidTrials: missed + wrongPressesRef.current,
      metrics: [
        { key: 'accuracy', labelKey: 'metric.accuracy', value: accuracy, unit: '%' },
        { key: 'hits', labelKey: 'game.fourkey.label', value: hitsRef.current, unit: 'count' },
        { key: 'misses', labelKey: 'metric.misses', value: missed, unit: 'count' },
        {
          key: 'wrong',
          labelKey: 'game.fourkey.wrongPresses',
          value: wrongPressesRef.current,
          unit: 'count',
        },
      ],
    });
  }, [finish, totalNotes]);

  useEffect(() => {
    const stop = startRafLoop((now) => {
      for (const note of notes) {
        const element = noteEls.current.get(note.id);
        if (!element) continue;
        const remaining = note.time - now;
        // Position the note centre on the judgement line at exactly zero time error.
        const lineCenter = PLAYFIELD_HEIGHT - 2 * PLAYFIELD_BORDER - LINE_BOTTOM - LINE_HEIGHT / 2;
        const y = lineCenter - NOTE_HEIGHT / 2 - (remaining / APPROACH_MS) * PLAYFIELD_HEIGHT;
        element.style.transform = `translateY(${y.toFixed(1)}px)`;
        if (remaining < -HIT_WINDOW_MS && !note.hit && !note.missed) {
          note.missed = true;
          element.style.opacity = '0';
        }
      }
      if (now >= endAt) {
        stop();
        complete();
      }
    });
    return stop;
  }, [complete, endAt, notes]);

  const updateHud = useCallback(() => {
    setHud({
      scoreLabel: t('game.fourkey.label'),
      scoreValue: String(hitsRef.current),
      statusKey: 'game.fourkey.label',
      detail: `${hitsRef.current}/${totalNotes}`,
      progress: hitsRef.current / totalNotes,
    });
  }, [setHud, totalNotes, t]);

  useEffect(() => {
    setHud({
      scoreLabel: t('game.fourkey.label'),
      scoreValue: '0',
      statusKey: 'game.fourkey.hint',
      trialIndex: 0,
      trialTotal: totalNotes,
      progress: 0,
    });
    return () => {
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    };
  }, [setHud, totalNotes, t]);

  const judge = useCallback(
    (lane: number, method: 'keyboard' | 'touch' | 'mouse') => {
      if (finishedRef.current) return;
      const now = monotonicNow();
      const candidates = notes
        .filter(
          (note) =>
            note.lane === lane &&
            !note.hit &&
            !note.missed &&
            Math.abs(note.time - now) <= HIT_WINDOW_MS,
        )
        .sort((a, b) => Math.abs(a.time - now) - Math.abs(b.time - now));
      const note = candidates[0];
      if (note) {
        note.hit = true;
        hitsRef.current += 1;
        setHits(hitsRef.current);
        const element = noteEls.current.get(note.id);
        if (element) {
          element.style.opacity = '0';
          element.style.backgroundColor = 'var(--c-success)';
        }
        sound.hit();
        setFlashLane(lane);
      } else {
        wrongPressesRef.current += 1;
        sound.miss();
        setFlashLane(-1);
      }
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setFlashLane(null), 100);
      updateHud();
      inputs.current.add(method);
    },
    [notes, sound, updateHud],
  );

  useGlobalKeydown((event) => {
    if (event.repeat) return;
    const code = normalizeKeyCode(event);
    const lane = keybinds.indexOf(code);
    if (lane >= 0) {
      judge(lane, 'keyboard');
      return true;
    }
    return false;
  });

  return (
    <div className="select-none">
      <div className="mb-2 flex items-center justify-between text-xs text-muted">
        <span>{t('game.fourkey.hint')}</span>
        <span className="tabular">
          {hits}/{totalNotes}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {[0, 1, 2, 3].map((lane) => (
          <button
            key={lane}
            type="button"
            aria-label={`${t('settings.keybindLane', { lane: lane + 1 })} – ${keyLabel(keybinds[lane] ?? 'KeyD')}`}
            onPointerDown={(event) => {
              event.preventDefault();
              if (event.button !== 0 && event.pointerType === 'mouse') return;
              judge(lane, inputMethodFromPointer(event.pointerType) === 'touch' ? 'touch' : 'mouse');
            }}
            className={cn(
              'relative overflow-hidden rounded-xl border transition-colors duration-75',
              flashLane === lane ? 'border-success' : flashLane === -1 ? 'border-danger' : 'border-line',
            )}
            style={{
              height: PLAYFIELD_HEIGHT,
              boxSizing: 'border-box',
              borderWidth: PLAYFIELD_BORDER,
              backgroundColor: 'var(--c-bg)',
              touchAction: 'manipulation',
            }}
          >
            <span
              className="absolute inset-x-0"
              style={{ bottom: LINE_BOTTOM, height: LINE_HEIGHT, backgroundColor: 'var(--c-muted)' }}
              aria-hidden="true"
            />
            <span className="absolute inset-x-0 bottom-1 text-center text-[10px] text-muted">
              {keyLabel(keybinds[lane] ?? 'KeyD')}
            </span>
            {notes
              .filter((note) => note.lane === lane)
              .map((note) => (
                <div
                  key={note.id}
                  data-testid="falling-note"
                  ref={(element) => {
                    if (element) noteEls.current.set(note.id, element);
                    else noteEls.current.delete(note.id);
                  }}
                  className="absolute left-1 right-1 rounded-[3px]"
                  style={{
                    top: 0,
                    height: NOTE_HEIGHT,
                    transform: 'translateY(-40px)',
                    backgroundColor: 'var(--c-accent)',
                    willChange: 'transform',
                  }}
                  aria-hidden="true"
                />
              ))}
          </button>
        ))}
      </div>
    </div>
  );
}
