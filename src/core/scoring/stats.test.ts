import { describe, expect, it } from 'vitest';
import { meanAbsoluteError, formatScoreNumber, cpmScoringTime, throughput } from './stats';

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

describe('CPM scoring time', () => {
  it('uses real time when longer than the applicable minimum', () => {
    expect(cpmScoringTime(350, true)).toBe(350);
    expect(cpmScoringTime(2500, false)).toBe(2500);
    expect(cpmScoringTime(2000, false)).toBe(2000);
  });
  it('charges fast incorrect responses and bounds instant correct inputs', () => {
    expect(cpmScoringTime(0, true)).toBe(120);
    expect(cpmScoringTime(1, false)).toBe(2000);
    expect(cpmScoringTime(100, true)).toBe(120);
    expect(throughput(12, 12 * cpmScoringTime(0, true))).toBe(500);
    expect(throughput(1, cpmScoringTime(120, true) + 11 * cpmScoringTime(0, false))).toBe(2.7);
  });
  it('penalizes a wrong trial without changing measured timing metrics', () => {
    const clean = Array.from({ length: 10 }, () => cpmScoringTime(1000, true)).reduce((a, b) => a + b, 0);
    const mixed = 8 * cpmScoringTime(1000, true) + 2 * cpmScoringTime(1000, false);
    expect(throughput(10, clean)).toBe(60);
    expect(throughput(8, mixed)).toBe(40);
    expect(throughput(0, 2000)).toBe(0);
    expect(throughput(1, Number.NaN)).toBe(0);
  });
});
