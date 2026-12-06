import type { MessageKey } from '@/locales/en';
import type { CategoryId, DeviceClass, Difficulty, InputMethod, RankTier, ScoreRecord } from '@/core/types';

export const categoryNameKey = (category: CategoryId): MessageKey =>
  `category.${category}.name` as MessageKey;

export const categoryDescKey = (category: CategoryId): MessageKey =>
  `category.${category}.desc` as MessageKey;

export const rankKey = (rank: RankTier): MessageKey => `rank.${rank}` as MessageKey;

export const inputKey = (input: InputMethod | 'unknown' | 'mixed'): MessageKey =>
  `input.${input}` as MessageKey;

export const difficultyKey = (difficulty: Difficulty): MessageKey =>
  `difficulty.${difficulty}` as MessageKey;

export const deviceKey = (device: DeviceClass): MessageKey => `device.${device}` as MessageKey;

export const directionKey = (direction: 'left' | 'right' | 'up' | 'down'): MessageKey =>
  `direction.${direction}` as MessageKey;

/** Human-readable exact score conditions for summaries, including unknown legacy settings. */
export function recordConditionLabel(
  game: import('@/games/registry/types').GameDefinition,
  record: ScoreRecord,
  t: (key: MessageKey) => string,
): string {
  const known = game.settings.map((setting) => {
    const value = record.settings[setting.id];
    const option = setting.options.find((item) => item.value === value);
    return t(setting.labelKey) + ': ' + (option ? t(option.labelKey) : String(value ?? '—'));
  });
  const extras = Object.entries(record.settings).filter(([key]) => !game.settings.some((setting) => setting.id === key)).map(([key, value]) => key + ': ' + String(value));
  return [t(inputKey(record.inputMethod)), t(difficultyKey(record.difficulty)), record.durationSec + 's', record.rulesVersion, ...known, ...extras].join(' · ');
}
