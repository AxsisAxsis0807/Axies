import { describe, expect, it } from 'vitest';
import { meanAbsoluteError } from './stats';

describe('absolute timing error', () => {
  it('does not cancel early and late offsets', () => {
    expect(meanAbsoluteError([-80, 80])).toBe(80);
    expect(meanAbsoluteError([-20, -60])).toBe(40);
    expect(meanAbsoluteError([])).toBe(0);
  });
});
