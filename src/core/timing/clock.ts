/**
 * Timing primitives for measurement.
 *
 * `performance.now()` is the only clock used for game measurement. It is monotonic and
 * sub-millisecond in modern browsers. `Date.now()` is used solely for display timestamps
 * and leaderboard periods, never for scoring.
 */

export function monotonicNow(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  // Extremely old environments: still monotonic-ish fallback. Note in session metadata.
  return Date.now();
}

export interface Stopwatch {
  readonly startedAt: number;
  elapsed(): number;
  reset(): void;
}

export function createStopwatch(): Stopwatch {
  let startedAt = monotonicNow();
  return {
    get startedAt() {
      return startedAt;
    },
    elapsed: () => monotonicNow() - startedAt,
    reset: () => {
      startedAt = monotonicNow();
    },
  };
}

/** Runs `fn` on animation frames until the returned function is called. */
export function startRafLoop(fn: (now: number) => void): () => void {
  if (typeof requestAnimationFrame !== 'function') {
    return () => undefined;
  }
  let frame = 0;
  let stopped = false;
  const tick = (now: number) => {
    if (stopped) return;
    fn(now);
    if (!stopped) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
  };
}

/** Cancellable `setTimeout` wrapper. */
export function schedule(fn: () => void, ms: number): () => void {
  const id = window.setTimeout(fn, Math.max(0, ms));
  return () => window.clearTimeout(id);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Mean absolute deviation, used for input consistency metrics. */
export function meanAbsoluteDeviation(values: number[]): number {
  if (values.length === 0) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return values.reduce((sum, value) => sum + Math.abs(value - mean), 0) / values.length;
}
