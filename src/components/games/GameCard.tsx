import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { GameDefinition } from '@/games/registry';
import { useAppData } from '@/core/storage/AppDataContext';
import { useI18n } from '@/core/i18n';
import { categoryNameKey, inputKey, rankKey, recordConditionLabel } from '@/core/i18n/labels';
import { latestConditionBest, scoreRank } from '@/core/scoring/records';
import { formatDurationSeconds, formatScore } from '@/core/scoring/stats';
import { Badge } from '@/components/ui/primitives';
import { GameArt } from '@/components/games/GameArt';
import { FavoriteButton } from '@/components/games/FavoriteButton';

export function GameCard({ game }: { game: GameDefinition }) {
  const { t } = useI18n();
  const { records } = useAppData();
  const pb = latestConditionBest(game, records);
  const rank = pb ? scoreRank(game, pb.score) : 'UNRANKED';
  const name = t(game.nameKey);
  const detailPath = `/games/${game.slug}`;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-card border border-line bg-card transition-colors duration-150 hover:border-accent/60">
      <Link to={detailPath} className="relative block focus-visible:outline-none" aria-label={name}>
        <GameArt game={game} className="h-28 w-full sm:h-32" />
      </Link>
      <div className="absolute right-2 top-2 z-10">
        <FavoriteButton gameId={game.id} gameName={name} size="sm" />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium uppercase tracking-wider text-muted">
          <span
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: game.accent }}
            aria-hidden="true"
          />
          <span>{t(categoryNameKey(game.category))}</span>
          <span aria-hidden="true">·</span>
          <span>{formatDurationSeconds(game.durationSec)}</span>
        </div>

        <h3 className="text-base font-semibold leading-snug">
          <Link to={detailPath} className="hover:text-accent">
            {name}
          </Link>
        </h3>
        <p className="line-clamp-2 text-sm text-muted">{t(game.descriptionKey)}</p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-2">
          <div className="min-w-0 text-xs">
            <div className="text-muted">{t('card.pb')}</div>
            <div className="truncate font-medium tabular text-ink">
              {pb ? formatScore(pb.score, pb.unit) : t('card.noPb')}
            </div>
            {pb ? <div className="mt-1 break-words text-[10px] text-muted">{recordConditionLabel(game, pb, t)}</div> : null}
          </div>
          <Badge tone={rank === 'UNRANKED' ? 'neutral' : 'accent'} title={t('game.provisionalRank')}>
            {t(rankKey(rank))}
          </Badge>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
          <span className="truncate text-[11px] text-muted" title={game.inputs.map((i) => t(inputKey(i))).join(', ')}>
            {game.inputs.map((input) => t(inputKey(input))).join(' / ')}
          </span>
          <Link
            to={detailPath}
            className="inline-flex h-8 items-center gap-1 rounded-control px-2 text-xs font-semibold text-accent hover:bg-surface"
          >
            {t('common.play')}
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
