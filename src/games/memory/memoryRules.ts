import type { GameSettings } from '@/core/types';

export function memoryPatternLength(round: number, grid: number): number {
  return Math.min(grid * grid - 1, 3 + Math.floor(round / 2));
}

/** Only supported conditions qualify for a rank; no coercion of unknown settings. */
export function memoryMaximum(settings: GameSettings): number | null {
  if ((settings.rounds !== '6' && settings.rounds !== '10') ||
      (settings.grid !== '4' && settings.grid !== '5')) return null;
  const rounds = Number(settings.rounds);
  const grid = Number(settings.grid);
  return Array.from({ length: rounds }, (_, round) => memoryPatternLength(round, grid))
    .reduce((sum, count) => sum + count, 0);
}
