import { describe, expect, it } from 'vitest';
import { InputTracker } from './device';

describe('input tracking', () => {
  it('distinguishes unknown, single and mixed input', () => {
    const tracker = new InputTracker();
    expect(tracker.primary()).toBe('unknown');
    tracker.add('touch');
    tracker.add('touch');
    expect(tracker.primary()).toBe('touch');
    tracker.add('keyboard');
    expect(tracker.primary()).toBe('mixed');
  });
});
