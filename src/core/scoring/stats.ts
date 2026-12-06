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

/** Correct answers per minute of measured response time. */
export function throughput(correct: number, responseTimeMs: number): number {
  if (correct <= 0 || responseTimeMs <= 0) return 0;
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

export function formatMetricValue(value: number, unit?: string, locale?: string): string {
  const number = (digits: number) => {
    const rounded = roundTo(value, digits);
    return locale ? new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(rounded) : String(rounded);
  };
  switch (unit) {
    case 'ms': return number(0) + ' ms';
    case '%': return locale ? new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(roundTo(value, 1) / 100) : number(1) + '%';
    case 'cpm': return number(1) + ' cpm';
    case 'tps': return number(2) + ' t/s';
    case 'sec': return number(1) + ' s';
    case 'count': return number(0);
    default: return number(Math.abs(value) >= 100 ? 0 : 1);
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
