import type { MessageKey } from '@/locales/en';
import type { CategoryId, DeviceClass, Difficulty, InputMethod, RankTier } from '@/core/types';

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
