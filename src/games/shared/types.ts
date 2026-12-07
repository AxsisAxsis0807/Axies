import type { GameOutcome, RankTier, ScoreRecord } from '@/core/types';

import type { RunSaveStatus } from '@/core/storage/storage';

export interface RunResult {
  saveStatus: RunSaveStatus;
  outcome: GameOutcome;
  record: ScoreRecord;
  previousBest: ScoreRecord | null;
  newBest: boolean;
  rank: RankTier;
}
