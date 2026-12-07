export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[middle] ?? 0;
  return ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
}

export function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const avg = mean(values);
  const variance =
    values.reduce((sum, value) => sum + (value - avg) * (value - avg), 0) / (values.length - 1);
  return Math.sqrt(variance);
}

export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/** Draft CPM rules: keep measured response time separate from charged scoring time. */
export const CPM_CORRECT_MIN_MS = 120;
export const CPM_INCORRECT_MIN_MS = 2000;

export function cpmScoringTime(responseTimeMs: number, correct: boolean): number {
  const minimum = correct ? CPM_CORRECT_MIN_MS : CPM_INCORRECT_MIN_MS;
  return Number.isFinite(responseTimeMs) ? Math.max(minimum, responseTimeMs) : minimum;
}

/** Correct answers per minute of charged response time. */
export function throughput(correct: number, responseTimeMs: number): number {
  if (!Number.isFinite(correct) || !Number.isFinite(responseTimeMs) || correct <= 0 || responseTimeMs <= 0) return 0;
  return roundTo(correct / (responseTimeMs / 60_000), 1);
}

export function scoreDecimals(unit: string): number {
  switch (unit) {
    case 'TPS':
      return 2;
    case 'cpm':
    case '%':
      return 1;
    default:
      return 0;
  }
}

export function formatMetricValue(value: number, unit?: string): string {
  const abs = Math.abs(value);
  switch (unit) {
    case 'ms':
      return `${Math.round(value)} ms`;
    case '%':
      return `${roundTo(value, 1)}%`;
    case 'cpm':
      return `${roundTo(value, 1)} cpm`;
    case 'tps':
      return `${roundTo(value, 2)} t/s`;
    case 'sec':
      return `${roundTo(value, 1)} s`;
    case 'count':
      return String(Math.round(value));
    default:
      return abs >= 100 ? String(Math.round(value)) : String(roundTo(value, 1));
  }
}

export function formatScoreNumber(value: number, unit: string, locale?: string): string {
  const decimals = scoreDecimals(unit);
  const rounded = roundTo(value, decimals);
  return locale ? new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(rounded) : rounded.toFixed(decimals);
}

export function formatScore(value: number, unit: string, locale?: string): string {
  return `${formatScoreNumber(value, unit, locale)}${unit ? ` ${unit}` : ''}`;
}

export function formatDurationSeconds(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  return rest === 0 ? `${minutes}m` : `${minutes}m ${rest}s`;
}

/** Mean absolute timing error; signed offsets must never cancel. */
export function meanAbsoluteError(values: number[]): number {
  return mean(values.map(Math.abs));
}
