import type { CategoryId } from '@/core/types';

export type PreviewPattern = 'rings' | 'grid' | 'wave' | 'cross' | 'arc' | 'blocks';

export interface CategoryMeta {
  id: CategoryId;
  accent: string;
  pattern: PreviewPattern;
}

/**
 * Category identity is fixed for the initial release. New games join a category;
 * the category list and accents stay stable so home and explore layouts never need edits.
 */
export const CATEGORY_META: Record<CategoryId, CategoryMeta> = {
  GENERAL: { id: 'GENERAL', accent: '#9B8CFF', pattern: 'rings' },
  AIM: { id: 'AIM', accent: '#6CC8F5', pattern: 'cross' },
  RHYTHM: { id: 'RHYTHM', accent: '#D6A0FF', pattern: 'wave' },
  MEMORY: { id: 'MEMORY', accent: '#42D6A4', pattern: 'grid' },
  FIGHTING: { id: 'FIGHTING', accent: '#F1C568', pattern: 'arc' },
  RACING: { id: 'RACING', accent: '#F16C7D', pattern: 'blocks' },
  STRATEGY: { id: 'STRATEGY', accent: '#79A6FF', pattern: 'cross' },
  INPUT: { id: 'INPUT', accent: '#5AD1C8', pattern: 'blocks' },
  AWARENESS: { id: 'AWARENESS', accent: '#F0A26C', pattern: 'rings' },
  PUZZLE: { id: 'PUZZLE', accent: '#B5E36B', pattern: 'grid' },
};

export function categoryAccent(category: CategoryId): string {
  return CATEGORY_META[category].accent;
}
