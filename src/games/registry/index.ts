import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { CategoryId, GameSettings } from '@/core/types';
import { GAME_CATALOG } from '@/games/registry/catalog';
import type { GameDefinition, GameModule, GameRuntimeProps } from '@/games/registry/types';

export type { GameDefinition, GameRuntimeProps, GameModule } from '@/games/registry/types';
export { GAME_CATALOG } from '@/games/registry/catalog';
export { CATEGORY_META, categoryAccent } from '@/games/registry/categories';
export type { CategoryMeta, PreviewPattern } from '@/games/registry/categories';

const loaders: Record<string, () => Promise<GameModule>> = {
  reaction: () => import('@/games/general/ReactionTime'),
  target: () => import('@/games/aim/TargetRush'),
  beat: () => import('@/games/rhythm/BeatAccuracy'),
  memory: () => import('@/games/memory/VisualMemory'),
  tapspeed: () => import('@/games/input/TapSpeed'),
  choice: () => import('@/games/general/ChoiceReaction'),
  fourkey: () => import('@/games/rhythm/FourKeyAccuracy'),
  command: () => import('@/games/fighting/CommandInput'),
  start: () => import('@/games/racing/StartReaction'),
  route: () => import('@/games/strategy/RoutePlanning'),
  search: () => import('@/games/awareness/VisualSearch'),
  shape: () => import('@/games/puzzle/ShapeMatching'),
};

export const GAME_COMPONENTS: Record<
  string,
  LazyExoticComponent<ComponentType<GameRuntimeProps>>
> = Object.fromEntries(
  Object.entries(loaders).map(([id, load]) => [id, lazy(load)]),
) as Record<string, LazyExoticComponent<ComponentType<GameRuntimeProps>>>;

export function getGameById(id: string): GameDefinition | undefined {
  return GAME_CATALOG.find((game) => game.id === id);
}

export function getGameBySlug(slug: string): GameDefinition | undefined {
  return GAME_CATALOG.find((game) => game.slug === slug);
}

export function getGameComponent(id: string): LazyExoticComponent<ComponentType<GameRuntimeProps>> | null {
  return GAME_COMPONENTS[id] ?? null;
}

export function gamesByCategory(category: CategoryId): GameDefinition[] {
  return GAME_CATALOG.filter((game) => game.category === category);
}

export function getDefaultSettings(game: GameDefinition): GameSettings {
  return Object.fromEntries(game.settings.map((setting) => [setting.id, setting.defaultValue]));
}

/** Merges stored preferences with the definition, discarding unknown or invalid values. */
export function resolveSettings(game: GameDefinition, stored?: GameSettings): GameSettings {
  const resolved: GameSettings = {};
  for (const setting of game.settings) {
    const candidate = stored?.[setting.id];
    const valid =
      typeof candidate === 'string' && setting.options.some((option) => option.value === candidate);
    resolved[setting.id] = valid ? (candidate as string) : setting.defaultValue;
  }
  return resolved;
}

export function settingNumber(settings: GameSettings, id: string, fallback: number): number {
  const value = settings[id];
  if (typeof value === 'string') {
    const parsed = Number.parseInt(value, 10);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function settingString(settings: GameSettings, id: string, fallback: string): string {
  const value = settings[id];
  return typeof value === 'string' ? value : fallback;
}
