import { describe, expect, it } from 'vitest';
import { en } from '@/locales/en';
import { ja } from '@/locales/ja';

describe('locales', () => {
  it('cover the same message keys', () => {
    expect(Object.keys(ja).sort()).toEqual(Object.keys(en).sort());
  });

  it('has no empty translations', () => {
    for (const [key, value] of Object.entries(en)) {
      expect(value.trim(), key).not.toBe('');
    }
    for (const [key, value] of Object.entries(ja)) {
      expect(value.trim(), key).not.toBe('');
    }
  });

  it('keeps interpolation placeholders in sync', () => {
    const placeholders = (value: string) => [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
    for (const [key, value] of Object.entries(en)) {
      expect(placeholders(ja[key as keyof typeof ja]), key).toEqual(placeholders(value));
    }
  });
});
