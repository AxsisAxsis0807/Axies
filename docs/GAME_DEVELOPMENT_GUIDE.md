# Game Development Guide

How to add a new measurement test without touching page code.

## 1. Checklist

1. Pick a stable `id` and URL `slug`, and an existing category.
2. Add locale keys (name, tagline, description, rules, in-game labels) to **both** `en.ts` and `ja.ts`.
3. Create the component in `src/games/<category>/`.
4. Add a `GameDefinition` to `src/games/registry/catalog.ts`.
5. Register the lazy import in `src/games/registry/index.ts`.
6. Add the slug to `scripts/game-slugs.json` (sitemap).
7. Add a unit test for the scoring math and, where sensible, a registry test.
8. Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.
9. Play it on a phone-sized viewport and with a keyboard before calling it done.

## 2. Runtime contract

```ts
export interface GameRuntimeProps {
  settings: GameSettings;              // resolved persisted settings
  finish: (outcome: GameOutcome) => void;
  setHud: (patch: HudState) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  sound: { hit(): void; miss(): void; cue(name: 'ready' | 'go' | 'hit' | 'miss' | 'best'): void };
}
```

`GameOutcome`:

```ts
{
  score: number;
  unit: string;                // 'ms' | '%' | 'cpm' | 'TPS' | 'pts' | ...
  lowerIsBetter: boolean;
  validTrials: number;
  invalidTrials: number;
  metrics: { key, labelKey, value, unit? }[];
  inputMethod?: 'touch' | 'mouse' | 'keyboard' | 'gamepad';
}
```

Call `finish` **exactly once**. `GameRunner` guards duplicates, but a double call usually means a leaked timer or listener.

## 3. Component skeleton

```tsx
import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameRuntimeProps } from '@/games/registry';
import { settingNumber } from '@/games/registry';
import { monotonicNow } from '@/core/timing/clock';
import { mean } from '@/core/scoring/stats';
import { useGlobalKeydown } from '@/games/shared/gameUtils';

export default function ExampleGame({ settings, finish, setHud, sound, t }: GameRuntimeProps) {
  const trials = settingNumber(settings, 'trials', 5);
  const [phase, setPhase] = useState<'wait' | 'go'>('wait');
  const times = useRef<number[]>([]);
  const shownAt = useRef(0);
  const timer = useRef<number | null>(null);
  const finished = useRef(false);
  const lastInput = useRef<'touch' | 'mouse' | 'keyboard'>();

  const clear = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const next = useCallback(() => {
    clear();
    setPhase('wait');
    timer.current = window.setTimeout(() => {
      shownAt.current = monotonicNow();
      setPhase('go');
      sound.cue('go');
    }, 900 + Math.random() * 1200);
  }, [clear, sound]);

  const hit = useCallback((method: 'touch' | 'mouse' | 'keyboard') => {
    if (finished.current || phase !== 'go') return;
    lastInput.current = method;
    times.current.push(monotonicNow() - shownAt.current);
    sound.hit();
    if (times.current.length >= trials) {
      finished.current = true;
      clear();
      finish({
        score: Math.round(mean(times.current)),
        unit: 'ms',
        lowerIsBetter: true,
        validTrials: times.current.length,
        invalidTrials: 0,
        inputMethod: lastInput.current,
        metrics: [{ key: 'average', labelKey: 'result.average', value: mean(times.current), unit: 'ms' }],
      });
    } else {
      next();
    }
  }, [clear, finish, next, phase, sound, trials]);

  useEffect(() => {
    next();
    return clear;
  }, [next, clear]);

  useGlobalKeydown((event) => {
    if (event.repeat) return;
    if (event.code === 'Space') { hit('keyboard'); return true; }
    return false;
  });

  return (
    <div className="flex min-h-[300px] flex-col items-center justify-center gap-4">
      <p className="text-sm text-muted">{phase === 'wait' ? t('...wait') : t('...go')}</p>
      <button
        type="button"
        aria-label={phase === 'wait' ? t('...wait') : t('...go')}
        onPointerDown={(event) => {
          if (event.button !== 0 && event.pointerType === 'mouse') return;
          hit(event.pointerType === 'touch' ? 'touch' : 'mouse');
        }}
        className="h-56 w-full max-w-md touch-manipulation rounded-2xl"
        style={{ backgroundColor: phase === 'go' ? 'var(--c-success)' : 'var(--c-surface)' }}
      />
    </div>
  );
}
```

## 4. Timing rules

- Use `monotonicNow()` (`performance.now()`), never `Date.now()`, for measurement.
- Start the clock when the stimulus is actually painted (in the timeout/RAF callback that sets the visible state), not when the schedule was created.
- Separate **stimulus onset** from **response handling**. If a handler can fire before onset, guard with phase and a `null` timestamp.
- Clamp and validate: reject impossible reactions (currently < 120 ms or > 3000 ms in Reaction Time), count them as invalid and repeat the trial.
- A run must have a bounded number of valid trials or a fixed duration; no unbounded loops.

## 5. Input rules

- Pointer: use `onPointerDown`, check `event.button` for mouse, use `event.pointerId` when you implement drag/multi-target logic.
- Touch: `touch-manipulation` and `select-none` on arenas; avoid 300 ms click delays and double-tap zoom.
- Keyboard: ignore `event.repeat`; consume the key only if the game handled it (the shared hook returns `true`).
- Gamepad: detect availability for the UI (`useGamepadStatus`), but do not assume a gamepad is present.
- Record the input method of the final valid action, so ranking buckets are honest.

## 6. Lifecycle and cleanup

- Register every `setTimeout`, `setInterval`, `requestAnimationFrame` and event listener.
- Clear timers when the phase changes, when the run finishes, and on unmount.
- Do not pause on blur; `useGameSession` invalidates the run. Games do not need their own visibility handling.
- Never call `finish` after unmount; use a `finished` ref plus cleanup.
- If you add audio, use `sound` cues rather than creating an `AudioContext` per game.

## 7. Settings

Define settings in the catalog:

```ts
settings: [
  select('trials', 'setting.trials', '5', [
    option('5', 'option.5'),
    option('10', 'option.10'),
  ]),
]
```

Read with `settingNumber(settings, 'trials', 5)` or `settings[id]`. The resolved value is persisted per game and sanitized on load. Settings that change scoring **must** be part of the ranking bucket (duration is; trial count is included in the record's settings but currently not a bucket dimension — document any new dimension before using it).

## 8. Localization

- Add every visible string to `en.ts` (`MessageKey` union) and `ja.ts`.
- In-game strings are passed through `t`; avoid template literals for user-visible copy.
- Units (`ms`, `%`, `cpm`), tags and key names stay untranslated.
- Update `ja.ts` in the same commit; the locale parity test enforces key coverage.

## 9. Catalog fields that must stay truthful

- `rulesVersion` — bump when scoring rules or accepted input change; it splits rankings.
- `gameVersion` — bump for non-scoring changes.
- `durationSec` — expected/typical duration; Tap Speed uses the selected duration for its bucket.
- `rankThresholds` — provisional bands; add realistic values, not aspirational ones.
- `accent` / `preview` — reuse the category accent and a supported pattern.
- `status` — `coming-soon` games must not be linked to a play route.

## 10. Review checklist

- [ ] No `Date.now()` in measurement; no floating promises.
- [ ] All timers/listeners/RAF cancelled; no state updates after finish.
- [ ] `finish` called once with correct unit, direction and trial counts.
- [ ] Invalid/early responses are counted and never scored.
- [ ] Keyboard, pointer and touch each work; key repeat ignored.
- [ ] Works at 320 px width without horizontal scroll.
- [ ] All copy localized in EN and JA; no hard-coded sentences.
- [ ] Typecheck, lint, unit tests and build pass.
- [ ] Ranking bucket implications documented.
