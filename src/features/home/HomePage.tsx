import { useState } from 'react';
import { Search } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { useAppData } from '@/core/storage/AppDataContext';
import { categoryNameKey } from '@/core/i18n/labels';
import { CATEGORY_IDS } from '@/core/types';
import { GAME_CATALOG, CATEGORY_META } from '@/games/registry';
import { latestPerGame } from '@/core/scoring/records';
import { usePageMeta } from '@/hooks/usePageMeta';
import { QuickGameCard } from '@/components/games/QuickGameCard';
import { AdSlot } from '@/features/advertisements/AdSlot';

const playable = GAME_CATALOG.filter((game) => game.status === 'playable');
const grid = 'grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5';

export default function HomePage() {
  const { t } = useI18n();
  const { records, favorites } = useAppData();
  const [query, setQuery] = useState('');
  usePageMeta({
    title: t('seo.homeTitle'),
    description: t('seo.homeDescription'),
    path: '/',
  });

  const search = query.trim().toLocaleLowerCase();
  const visible = playable.filter((game) =>
    [t(game.nameKey), t(game.taglineKey), t(game.descriptionKey), t(categoryNameKey(game.category)), ...game.tags]
      .join(' ')
      .toLocaleLowerCase()
      .includes(search),
  );
  const recent = [...latestPerGame(records).values()]
    .sort((a, b) => b.playedAt - a.playedAt)
    .flatMap((record) => playable.filter((game) => game.id === record.gameId))
    .slice(0, 4);
  const favoriteGames = playable.filter((game) => favorites.includes(game.id));

  return (
    <div className="animate-fade-in">
      <header className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t('library.title')}</h1>
        <p className="mt-1 text-sm text-muted">{t('library.subtitle')}</p>
        <div className="relative mt-3 max-w-xl">
          <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label={t('library.search')}
            placeholder={t('library.search')}
            className="h-11 w-full rounded-control border border-line bg-card pl-10 pr-3 text-sm text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          />
        </div>
      </header>

      <div className="space-y-6">
        {CATEGORY_IDS.map((category) => {
          const games = visible.filter((game) => game.category === category);
          if (games.length === 0) return null;
          return (
            <section key={category} aria-labelledby={`library-${category}`}>
              <h2 id={`library-${category}`} className="mb-2 flex items-center gap-2 text-lg font-semibold">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: CATEGORY_META[category].accent }} aria-hidden="true" />
                {t(categoryNameKey(category))}
              </h2>
              <div className={grid}>
                {games.map((game) => <QuickGameCard key={game.id} game={game} />)}
              </div>
            </section>
          );
        })}
        {visible.length === 0 && <p role="status" className="rounded-card border border-line p-4 text-sm text-muted">{t('explore.emptyTitle')}</p>}
      </div>

      {!search && recent.length > 0 && (
        <section className="mt-8" aria-labelledby="library-recent">
          <h2 id="library-recent" className="mb-2 text-lg font-semibold">{t('home.recent')}</h2>
          <div className={grid}>{recent.map((game) => <QuickGameCard key={game.id} game={game} />)}</div>
        </section>
      )}
      {!search && favoriteGames.length > 0 && (
        <section className="mt-8" aria-labelledby="library-favorites">
          <h2 id="library-favorites" className="mb-2 text-lg font-semibold">{t('home.favorites')}</h2>
          <div className={grid}>{favoriteGames.map((game) => <QuickGameCard key={game.id} game={game} />)}</div>
        </section>
      )}
      <AdSlot slot="home" className="mt-8" />
    </div>
  );
}
