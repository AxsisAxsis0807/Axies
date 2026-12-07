# Scoring Specification

Every game produces one primary score with an explicit unit and direction. Scores are **device-measured** and only comparable inside the same bucket (see `RANKING_SPEC.md`). Ranks are provisional.

## 1. Common rules

- Timing uses `performance.now()` via `monotonicNow()`; wall-clock time is never used for measurement.
- A score is computed only from **valid** trials/responses. Early taps, wrong answers, timeouts and (> bound) slow responses increment `invalidTrials` and do not contribute.
- `validTrials` records how many measurements contributed; `invalidTrials` records rejected attempts.
- Scores are rounded for display only after the run; the stored record keeps the computed value (rounded by the game where meaningful).
- A run that is aborted, loses focus or becomes hidden is invalidated and **not** stored.
- Lower-is-better games store the raw mean; equality is not treated as a new personal best.

## 2. Units

| Unit | Meaning |
| --- | --- |
| `ms` | milliseconds; lower is better unless stated |
| `%` | percentage 0–100; higher is better |
| `cpm` | correct responses per minute of measured response time |
| `TPS` | taps per second |
| `pts` | points (correct cells) |

Throughput games use:

```
cpm = correct / (sum of valid response times in ms / 60 000)
```

Only correct responses contribute to `sumRt` in throughput games; misses/timeouts add to invalid counts. This keeps the rate honest: guessing fast cannot inflate it.

## 3. Per-game definitions

### Reaction Time — General — `ms`, lower
Five valid reactions (5/10/15 by setting). Stimulus appears after 900–2800 ms; the score is the arithmetic mean of valid trials.

- Invalid: response before green, or < 120 ms (anticipation).
- Added in this build: responses > 3000 ms are treated as distraction, counted invalid and the trial repeats.
- Metrics: average, best, worst, standard deviation, early count.

### Target Rush — Aim — `ms`, lower
A sequence of targets (12/20). Score is the mean time from target appearance to a valid hit.

- Only the primary pointer counts; misses and out-of-order hits do not score.
- Metrics include hits, misses and mean time.

### Beat Accuracy — Rhythm — `ms`, lower
Notes at 100/120/140 BPM. The score is the mean absolute timing error against the beat grid, in milliseconds.

- A visual beat is used; audio is optional and never required.
- Early/late taps beyond the scoring window count as misses.

### Visual Memory — Memory — `pts`, higher
Six or ten rounds on a 4×4/5×5 grid. Cells flash, then the player selects them. Score is the total number of correctly recalled cells across rounds.

- Wrong cells cost accuracy but the score stays a count of correct cells.
- Metrics: correct cells, wrong cells, rounds.

### Tap Speed — Input — `TPS`, higher
A fixed 5/10/20 second window. Score is valid taps ÷ elapsed seconds.

- Pointer and keyboard taps both count; key repeat is ignored.
- The selected duration is the ranking bucket duration.

### Choice Reaction — General — `cpm`, higher
Twelve or twenty trials. An arrow appears after 500–1300 ms; the player chooses the matching direction within 2 s.

- Correct responses contribute their reaction time; wrong responses and timeouts are invalid.
- Score is throughput (correct per measured minute).
- Metrics: correct, misses, timeouts, accuracy %, mean correct reaction time.

### 4-Key Accuracy — Rhythm — `%`, higher
Notes or chords on four lanes at 100/120/140 BPM. Score is `correct / total notes × 100`.

- Wrong-lane hits and missed notes reduce accuracy.
- Keyboard lanes use the keybinds in Settings.

### Command Input — Fighting — `cpm`, higher
Eight or twelve command sequences of 3/4/5 directions. A sequence must be entered in order.

- A completed sequence is correct; a wrong direction fails the sequence.
- Score is correct sequences per measured minute.

### Start Reaction — Racing — `ms`, lower
Five or ten start-light trials. The score is the mean reaction to the start signal.

- Early starts invalidate the trial.
- Same lower bound protection as Reaction Time (< 120 ms invalid).

### Route Planning — Strategy — `cpm`, higher
Eight or twelve small route/arithmetic puzzles. Each correct answer records its response time.

- Score is correct answers per measured minute.
- Wrong answers are invalid and move on.

### Visual Search — Awareness — `cpm`, higher
Ten or fifteen grids (4×4/5×5/6×6) with one odd cell. The player finds the odd cell.

- Correct finds contribute response time; wrong taps count invalid.
- Score is correct finds per measured minute.

### Shape Matching — Puzzle — `cpm`, higher
Eight or twelve rounds: match the shown shape to its identical pair among options.

- Correct matches contribute response time; wrong selections are invalid.
- Score is correct matches per measured minute.

## 4. Metrics (not the score)

Metrics exist to explain a run, never to replace the primary score: averages, best/worst, standard deviation, accuracy, counts, timeouts. They are stored on the record and displayed on the result panel. They are sanitized on import (`ms`, `%`, `cpm`, `tps`, `sec`, `count`, or plain).

## 5. Personal bests

- A personal best is the best record for a game, optionally filtered by input method.
- The result screen compares against the **same bucket** (input, difficulty, duration, rules version) using `bestInBucket`.
- `delta = new score − previous best`, displayed with sign and unit. For lower-is-better games a negative delta is an improvement.
- Equal scores are not "new best". The earliest achieved score wins tie-breaks in `bestRecord`.

## 6. Record shape

```ts
{
  id, gameId, slug, score, unit, lowerIsBetter,
  inputMethod, deviceClass, difficulty, durationSec,
  rulesVersion, gameVersion, validTrials, invalidTrials,
  metrics[], settings, playedAt, sessionMs
}
```

`sessionMs` is wall-clock time inside the run for context only; it is not used in scoring.

## 7. Anti-gaming and integrity

- Focus loss or a hidden tab invalidates the run; there is no pause-and-resume.
- Early/impossible responses are rejected and counted.
- Throughput uses response time, not just totals, so spamming cannot inflate cpm.
- The app is client-only: a determined user can still tamper with local storage. Records are validated on import, but **local scores are not authoritative** and must never be presented as verified competitive results. A future online ranking requires server-side run verification (see `RANKING_SPEC.md`).

## 8. Versioning

Bump `rulesVersion` when any of these change: timing rules, accepted inputs, invalid-response bounds, trial counts that affect the score, scoring formula. Existing records keep their old rules version and remain in their original bucket. Bump `gameVersion` for presentation or non-scoring changes.

## 9. Repair revision 1.1.0
Beat Accuracy now uses mean absolute error as originally specified. Input attribution records mixed methods separately. Start Reaction lower bound matches the stated 120 ms. Historical values are not recalculated. Four-Key stray-input penalty and Beat minimum hit coverage remain specification questions; no new scoring formula has been approved or introduced.

## Visual Search rules 1.2.0
A wrong selection consumes one round, as the user-facing rules already specify, and records the actual input method. The next grid appears after feedback. Each round contributes response time once. Old records retain their original rules and values. This does not settle the remaining cross-game throughput or hit-coverage specification questions.

Visual Memory and Command Input also use rules 1.2.0 after duplicate/rapid-input correctness fixes. The mathematical score definitions are unchanged and historical results are not recomputed.

## Rhythm presentation repair
Beat lead-in no longer displays phantom sweeps and remaining beats count elapsed judgement windows, independent of hits. Four-Key notes are centred on the physical judgement line at their scheduled time. Scoring windows and formulas unchanged; gameVersion 1.0.1 for both. Deterministic runtime tests cover hits, boundary inputs, duplicates, missed notes, stray presses and all six two-lane chords. These are simulated-clock tests, not hardware latency measurements.

## Visual Memory rules 1.3.0
Each round accepts exactly as many distinct selections as the flashed pattern contains. A wrong cell consumes one attempt; repeated selections of either a correct or wrong cell are ignored. After the attempt budget is exhausted, the next round begins. Score remains total correct cells, accuracy is correct cells divided by total available attempts, and invalidTrials counts wrong distinct selections. Earlier rules 1.0–1.2 records remain unchanged and separate. Rank thresholds are still provisional; calibration across round counts is unresolved (the six-round maximum is 24, below the current Grandmaster threshold of 28).

## Rhythm scoring rules 1.2.0 (draft calibration)
Beat Accuracy retains its ±180 ms judgement window and first-attempt-per-beat logic. Its main score is round((sum absolute hit errors + 180 × (missed beats + extra presses)) / total beats), capped at 1000 ms; zero hits score 1000 ms. Extra presses are duplicate inputs in an already consumed beat's interval; inputs outside the chart's beat intervals remain ignored. An out-of-window first attempt consumes that beat and is counted as one missed beat, not twice. Raw mean error, best and deviation describe hits only and are omitted for zero hits. Invalid trials include misses and extra presses. Four-Key score is round to one decimal of 100 × hits / (total notes + stray presses); no hits score zero. Unhit notes count as misses even if no final render frame updated their elements. Chords select distinct lanes without a retry loop. Prior records remain unchanged and separated by rulesVersion. Existing rank thresholds remain provisional and are not empirically calibrated. These penalty formulas are draft design decisions pending owner/final review.
