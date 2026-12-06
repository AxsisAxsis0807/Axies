import type { GameOutcome, RankTier, ScoreRecord } from '@/core/types';

export interface RunResult {
  outcome: GameOutcome;
  record: ScoreRecord;
  previousBest: ScoreRecord | null;
  newBest: boolean;
  rank: RankTier;
}
