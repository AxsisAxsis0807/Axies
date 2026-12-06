import { describe, expect, it } from 'vitest';
import { meanAbsoluteError, formatScoreNumber } from './stats';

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
