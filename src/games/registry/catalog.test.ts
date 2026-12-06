import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GAME_CATALOG, GAME_COMPONENTS, CATEGORY_META, getDefaultSettings, resolveSettings } from '@/games/registry';
import { CATEGORY_IDS, DIFFICULTIES } from '@/core/types';
import { en } from '@/locales/en';
import { ja } from '@/locales/ja';
import { rankForScore } from '@/core/scoring/rank';

const slugsFile = JSON.parse(
  readFileSync(resolve(process.cwd(), 'scripts/game-slugs.json'), 'utf8'),
) as { slugs: string[] };

describe('game catalog', () => {
  it('has twelve implemented, playable games', () => {
    expect(GAME_CATALOG).toHaveLength(12);
    expect(GAME_CATALOG.every((game) => game.status === 'playable')).toBe(true);
  });

  it('uses unique ids and URL slugs', () => {
    expect(new Set(GAME_CATALOG.map((game) => game.id)).size).toBe(GAME_CATALOG.length);
    expect(new Set(GAME_CATALOG.map((game) => game.slug)).size).toBe(GAME_CATALOG.length);
    for (const game of GAME_CATALOG) {
      expect(game.slug).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it('maps every game to a lazy component', () => {
    for (const game of GAME_CATALOG) {
      expect(GAME_COMPONENTS[game.id]).toBeDefined();
    }
  });

  it('covers every category at least once and only known categories', () => {
    for (const category of CATEGORY_IDS) {
      expect(CATEGORY_META[category]).toBeDefined();
      expect(GAME_CATALOG.some((game) => game.category === category)).toBe(true);
    }
    for (const game of GAME_CATALOG) {
      expect(CATEGORY_IDS).toContain(game.category);
      expect(DIFFICULTIES).toContain(game.difficulty);
      expect(game.accent).toBe(CATEGORY_META[game.category].accent);
    }
  });

  it('has translatable names, descriptions, rules and setting labels', () => {
    for (const game of GAME_CATALOG) {
      for (const key of [
        game.nameKey,
        game.taglineKey,
        game.descriptionKey,
        game.rulesKey,
        ...game.settings.map((setting) => setting.labelKey),
        ...game.settings.flatMap((setting) => setting.options.map((option) => option.labelKey)),
      ]) {
        expect(en[key], key).toBeTruthy();
        expect(ja[key], key).toBeTruthy();
      }
    }
  });

  it('has eight descending rank bands per game and valid defaults', () => {
    for (const game of GAME_CATALOG) {
      expect(game.rankThresholds).toHaveLength(8);
      const ordered = [...game.rankThresholds].sort((a, b) => b.min - a.min);
      const ascending = [...game.rankThresholds].sort((a, b) => a.min - b.min);
      const sequence = game.score.direction === 'higher' ? ordered : ascending;
      for (let index = 1; index < sequence.length; index += 1) {
        expect(sequence[index]!.min).not.toBe(sequence[index - 1]!.min);
      }
      const defaults = getDefaultSettings(game);
      for (const setting of game.settings) {
        expect(setting.options.some((option) => option.value === defaults[setting.id])).toBe(true);
      }
      expect(resolveSettings(game, { unknown: 'x' })).toEqual(defaults);
      expect(rankForScore({ direction: game.score.direction, thresholds: game.rankThresholds }, 0)).toBeDefined();
    }
  });

  it('keeps sitemap slugs in sync with the implemented games', () => {
    expect([...slugsFile.slugs].sort()).toEqual(GAME_CATALOG.map((game) => game.slug).sort());
  });
});
