import { Link } from 'react-router-dom';
import { GameArt } from '@/components/games/GameArt';
import { FavoriteButton } from '@/components/games/FavoriteButton';
import { useI18n } from '@/core/i18n';
import type { GameDefinition } from '@/games/registry';

/** Compact, game-first tile; detailed measurement information remains on the detail page. */
export function QuickGameCard({ game }: { game: GameDefinition }) {
  const { t } = useI18n();
  const name = t(game.nameKey);
  const playable = game.status === 'playable';
  const detailPath = `/games/${game.slug}`;
  return (
    <article className="relative min-w-0 overflow-hidden rounded-card border border-line bg-card transition-colors hover:border-accent">
      <Link
        to={playable ? `${detailPath}/play` : detailPath}
        aria-label={name}
        className="block rounded-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-accent"
      >
        <GameArt game={game} className="h-20 w-full sm:h-24" glyphClassName="text-4xl" />
        <div className="px-3 pb-2 pt-2.5">
          <h3 className="break-words text-sm font-semibold leading-tight sm:text-base">{name}</h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{t(game.taglineKey)}</p>
          {!playable && <p className="mt-1 text-xs text-muted">{t('common.comingSoon')}</p>}
        </div>
      </Link>
      <div className="flex items-center justify-between gap-1 px-3 pb-2">
        <Link to={detailPath} aria-label={t('library.detailsFor', { name })} className="inline-flex min-h-10 items-center rounded-control text-xs text-muted hover:text-accent">
          {t('library.details')}
        </Link>
        <FavoriteButton gameId={game.id} gameName={name} />
      </div>
    </article>
  );
}
