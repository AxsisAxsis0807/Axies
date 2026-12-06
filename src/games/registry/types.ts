import type { ComponentType } from 'react';
import type { MessageKey } from '@/locales/en';
import type {
  CategoryId,
  DeviceClass,
  Difficulty,
  GameOutcome,
  GameSettings,
  HudState,
  InputMethod,
  RankThreshold,
} from '@/core/types';
import type { PreviewPattern } from '@/games/registry/categories';

export interface SettingOption {
  value: string;
  labelKey: MessageKey;
}

export interface GameSettingDefinition {
  id: string;
  type: 'select';
  labelKey: MessageKey;
  options: SettingOption[];
  defaultValue: string;
}

export interface GameRuntimeProps {
  settings: GameSettings;
  finish: (outcome: GameOutcome) => void;
  setHud: (patch: HudState) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  sound: {
    hit: () => void;
    miss: () => void;
    cue: (name: 'ready' | 'go' | 'hit' | 'miss' | 'best') => void;
  };
}

export interface GameDefinition {
  /** Stable internal id. Used in storage and URLs are built from `slug`. */
  id: string;
  slug: string;
  nameKey: MessageKey;
  taglineKey: MessageKey;
  descriptionKey: MessageKey;
  rulesKey: MessageKey;
  category: CategoryId;
  tags: string[];
  devices: DeviceClass[];
  inputs: InputMethod[];
  difficulty: Difficulty;
  /** Expected play time in seconds, used for filters and cards. */
  durationSec: number;
  score: {
    unit: string;
    direction: 'higher' | 'lower';
  };
  rulesVersion: string;
  gameVersion: string;
  /** Catalog publication date, used for the “newest” sort. */
  addedAt: string;
  status: 'playable' | 'coming-soon';
  rankingSupported: boolean;
  settings: GameSettingDefinition[];
  /** Provisional calibration bands; see SCORING_SPEC.md. */
  rankThresholds: RankThreshold[];
  rankProvisional: boolean;
  accent: string;
  preview: { glyph: string; pattern: PreviewPattern };
}

export interface GameModule {
  default: ComponentType<GameRuntimeProps>;
}
