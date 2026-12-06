import { describe, expect, it } from 'vitest';
import { meanAbsoluteError, formatScoreNumber, formatMetricValue } from './stats';

describe('absolute timing error', () => {
  it('does not cancel early and late offsets', () => {
    expect(meanAbsoluteError([-80, 80])).toBe(80);
    expect(meanAbsoluteError([-20, -60])).toBe(40);
    expect(meanAbsoluteError([])).toBe(0);
  });
});

it('preserves score decimals and locale formatting', () => {
  expect(formatScoreNumber(7.25, 'TPS')).toBe('7.25');
  expect(formatScoreNumber(89.5, '%', 'de-DE')).toBe('89,5');
});

it('localizes metric numbers and percentages without changing measured values', () => {
  expect(formatMetricValue(12.34, 'tps', 'de-DE')).toBe('12,34 t/s');
  expect(formatMetricValue(89.5, '%', 'de-DE')).toBe(new Intl.NumberFormat('de-DE', { style: 'percent', maximumFractionDigits: 1 }).format(0.895));
  expect(formatMetricValue(1234, 'count', 'ar')).toBe(new Intl.NumberFormat('ar').format(1234));
});
