import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  Star,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { useAppData } from '@/core/storage/AppDataContext';
import { categoryDescKey, categoryNameKey, rankKey } from '@/core/i18n/labels';
import { CATEGORY_IDS, type ScoreRecord } from '@/core/types';
import { GAME_CATALOG, CATEGORY_META } from '@/games/registry';
import { latestPerGame, personalBest, scoreRank } from '@/core/scoring/records';
import { formatScore } from '@/core/scoring/stats';
import { usePageMeta } from '@/hooks/usePageMeta';
import { CategoryCard } from '@/components/games/CategoryCard';
import { GameCard } from '@/components/games/GameCard';
import { Badge, Card, SectionHeader } from '@/components/ui/primitives';
import { ButtonLink } from '@/components/ui/Button';
import { GameArt } from '@/components/games/GameArt';
import { AdSlot } from '@/features/advertisements/AdSlot';

export default function HomePage() {
  const { t, formatDate } = useI18n();
  const { records, favorites } = useAppData();
  usePageMeta({
    title: t('seo.homeTitle'),
    description: t('seo.homeDescription'),
    path: '/',
  });

  const latest = latestPerGame(records);
  const recent = [...latest.values()].sort((a, b) => b.playedAt - a.playedAt).slice(0, 3);
  const bests = GAME_CATALOG.map((game) => ({
    game,
    record: personalBest(records, game.id, game.score.direction === 'lower'),
  })).filter((entry): entry is { game: (typeof GAME_CATALOG)[number]; record: ScoreRecord } =>
    Boolean(entry.record),
  );
  const favoriteGames = GAME_CATALOG.filter((game) => favorites.includes(game.id)).slice(0, 3);
  const quickGames = GAME_CATALOG.slice(0, 3);
  const recommended = GAME_CATALOG.slice(0, 6);

  return (
    <div className="animate-fade-in">
      <section className="relative overflow-hidden rounded-card border border-line bg-card">
        <div
          className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full opacity-40 blur-3xl"
          style={{ backgroundColor: 'var(--c-accent)' }}
          aria-hidden="true"
        />
        <div className="relative grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.35fr_0.65fr] lg:p-10">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">
              {t('home.heroEyebrow')}
            </p>
            <h1 className="mt-2 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
              {t('home.heroTitle1')}
              <br />
              <span style={{ color: 'var(--c-accent)' }}>{t('home.heroTitle2')}</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              {t('home.heroBody')}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <ButtonLink to="/explore" variant="primary" size="lg">
                {t('home.ctaExplore')}
                <ArrowRight size={16} aria-hidden="true" />
              </ButtonLink>
              <ButtonLink to="/leaderboards" variant="secondary" size="lg">
                <Trophy size={16} aria-hidden="true" />
                {t('home.ctaLeaderboards')}
              </ButtonLink>
            </div>
            <div className="mt-6 flex flex-wrap gap-5 text-xs text-muted">
              <span>
                <strong className="mr-1 text-lg font-bold tabular text-ink">{GAME_CATALOG.length}</strong>
                {t('home.statPlayable')}
              </span>
              <span>
                <strong className="mr-1 text-lg font-bold tabular text-ink">
                  {CATEGORY_IDS.length}
                </strong>
                {t('home.statCategories')}
              </span>
              <span>
                <strong className="mr-1 text-lg font-bold tabular text-ink">{records.length}</strong>
                {t('home.statRecords')}
              </span>
            </div>
          </div>

          <div className="hidden flex-col justify-between gap-3 rounded-card border border-line bg-surface/60 p-4 lg:flex">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-widest text-muted">
              <span>REGISTRY</span>
              <span className="tabular">v0.3</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {GAME_CATALOG.slice(0, 4).map((game) => (
                <Link
                  key={game.id}
                  to={`/games/${game.slug}`}
                  className="flex flex-col gap-1 rounded-lg border border-line bg-card p-2.5 transition-colors hover:border-accent"
                >
                  <span style={{ color: game.accent }} aria-hidden="true" className="text-lg">
                    {game.preview.glyph}
                  </span>
                  <span className="truncate text-[11px] font-medium">{t(game.nameKey)}</span>
                </Link>
              ))}
            </div>
            <p className="text-[11px] leading-relaxed text-muted">{t('home.methodologyBody')}</p>
          </div>
        </div>
      </section>

      <section className="mt-8">
        <SectionHeader
          title={t('home.categories')}
          subtitle={t('home.categoriesSub')}
          action={
            <Link to="/explore" className="text-xs font-medium text-accent hover:underline">
              {t('common.viewAll')}
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {CATEGORY_IDS.map((category) => (
            <CategoryCard
              key={category}
              category={category}
              count={GAME_CATALOG.filter((game) => game.category === category).length}
            />
          ))}
        </div>
      </section>

      <section className="mt-8">
        <SectionHeader
          title={t('home.quickPlay')}
          subtitle={t('home.quickPlaySub')}
          action={
            <Link to="/explore" className="text-xs font-medium text-accent hover:underline">
              {t('common.viewAll')}
            </Link>
          }
        />
        <div className="grid gap-2 sm:grid-cols-3">
          {quickGames.map((game) => (
            <Link
              key={game.id}
              to={`/games/${game.slug}`}
              className="group flex items-center gap-3 rounded-card border border-line bg-card p-3 transition-colors hover:border-accent"
            >
              <GameArt game={game} className="h-14 w-14 shrink-0 rounded-lg" glyphClassName="text-2xl" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{t(game.nameKey)}</span>
                <span className="block truncate text-[11px] text-muted">{t(game.taglineKey)}</span>
              </span>
              <ArrowRight size={16} className="shrink-0 text-muted group-hover:text-accent" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <SectionHeader title={t('home.recommended')} subtitle={t('home.recommendedSub')} />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {recommended.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </section>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <SectionHeader
            title={t('home.recent')}
            subtitle={t('home.recentSub')}
            action={
              <Link to="/profile" className="text-xs font-medium text-accent hover:underline">
                {t('common.viewAll')}
              </Link>
            }
          />
          {recent.length > 0 ? (
            <ul className="divide-y divide-line">
              {recent.map((record) => {
                const game = GAME_CATALOG.find((item) => item.id === record.gameId);
                if (!game) return null;
                return (
                  <li key={record.id}>
                    <Link
                      to={`/games/${game.slug}`}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-accent"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span style={{ color: game.accent }} aria-hidden="true">
                          {game.preview.glyph}
                        </span>
                        <span className="truncate">{t(game.nameKey)}</span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block font-medium tabular">
                          {formatScore(record.score, record.unit)}
                        </span>
                        <span className="block text-[11px] text-muted">
                          {formatDate(record.playedAt)}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-line py-8 text-center">
              <Target size={22} className="text-muted" aria-hidden="true" />
              <p className="text-sm font-medium">{t('home.recentEmpty')}</p>
              <p className="text-xs text-muted">{t('home.recentEmptyBody')}</p>
              <ButtonLink to="/explore" size="sm" className="mt-1">
                {t('common.play')}
              </ButtonLink>
            </div>
          )}
        </Card>

        <Card className="p-4">
          <SectionHeader
            title={t('home.bests')}
            subtitle={t('home.bestsEmptyBody')}
            action={
              <Link to="/statistics" className="text-xs font-medium text-accent hover:underline">
                {t('common.viewAll')}
              </Link>
            }
          />
          {bests.length > 0 ? (
            <ul className="divide-y divide-line">
              {bests.slice(0, 4).map(({ game, record }) => (
                <li key={game.id}>
                  <Link
                    to={`/games/${game.slug}`}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-accent"
                  >
                    <span className="min-w-0 truncate">{t(game.nameKey)}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="font-medium tabular">{formatScore(record.score, record.unit)}</span>
                      <Badge tone="accent">{t(rankKey(scoreRank(game, record.score)))}</Badge>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-line py-8 text-center">
              <TrendingUp size={22} className="text-muted" aria-hidden="true" />
              <p className="text-sm font-medium">{t('home.bestsEmpty')}</p>
              <p className="text-xs text-muted">{t('home.bestsEmptyBody')}</p>
            </div>
          )}
        </Card>
      </div>

      <section className="mt-8">
        <SectionHeader
          title={t('home.favorites')}
          action={
            <Link to="/favorites" className="text-xs font-medium text-accent hover:underline">
              {t('common.viewAll')}
            </Link>
          }
        />
        {favoriteGames.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {favoriteGames.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-dashed border-line bg-surface/40 px-4 py-4">
            <div className="flex items-center gap-3">
              <Star size={20} className="text-muted" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium">{t('home.favoritesEmpty')}</p>
                <p className="text-xs text-muted">{t('home.favoritesEmptyBody')}</p>
              </div>
            </div>
            <ButtonLink to="/explore" size="sm">
              {t('favorites.explore')}
            </ButtonLink>
          </div>
        )}
      </section>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <Card className="flex items-start gap-3 p-4">
          <CalendarClock size={22} style={{ color: 'var(--c-warning)' }} aria-hidden="true" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold">{t('home.daily')}</h2>
              <Badge tone="warning">{t('common.comingSoon')}</Badge>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted">{t('home.dailyBody')}</p>
          </div>
        </Card>
        <Card className="flex items-start gap-3 p-4">
          <Zap size={22} style={{ color: 'var(--c-accent)' }} aria-hidden="true" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold">{t('home.newGames')}</h2>
              <Badge tone="accent">96+</Badge>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted">{t('home.newGamesBody')}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {CATEGORY_IDS.slice(0, 5).map((category) => (
                <span
                  key={category}
                  className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-[10px] text-muted"
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: CATEGORY_META[category].accent }}
                    aria-hidden="true"
                  />
                  {t(categoryNameKey(category))}
                </span>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-muted">{t(categoryDescKey('AWARENESS'))}</p>
          </div>
        </Card>
      </div>

      <AdSlot slot="home" className="mt-8" />
    </div>
  );
}
