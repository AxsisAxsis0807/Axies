import { Star } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { useAppData } from '@/core/storage/AppDataContext';
import { GAME_CATALOG } from '@/games/registry';
import { usePageMeta } from '@/hooks/usePageMeta';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/primitives';
import { ButtonLink } from '@/components/ui/Button';
import { GameCard } from '@/components/games/GameCard';

export default function FavoritesPage() {
  const { t } = useI18n();
  const { favorites } = useAppData();
  const games = GAME_CATALOG.filter((game) => favorites.includes(game.id));

  usePageMeta({
    title: t('seo.favoritesTitle'),
    description: t('seo.favoritesDescription'),
    path: '/favorites',
  });

  return (
    <div className="animate-fade-in">
      <PageHeader title={t('favorites.title')} subtitle={t('favorites.subtitle')} />

      {games.length === 0 ? (
        <EmptyState
          icon={<Star size={26} />}
          title={t('favorites.empty')}
          body={t('favorites.emptyBody')}
          action={
            <ButtonLink to="/explore" variant="primary">
              {t('favorites.explore')}
            </ButtonLink>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {games.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </div>
  );
}
