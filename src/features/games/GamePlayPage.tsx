import { useNavigate, useParams } from 'react-router-dom';
import { getGameBySlug } from '@/games/registry';
import { GameRunner } from '@/games/shared/GameRunner';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useI18n } from '@/core/i18n';
import { NotFoundPage } from '@/features/not-found/NotFoundPage';

export default function GamePlayPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const game = slug ? getGameBySlug(slug) : undefined;

  usePageMeta({
    title: game ? `${t(game.nameKey)} ${t('seo.gameSuffix')}` : t('seo.homeTitle'),
    path: game ? `/games/${game.slug}` : '/',
    noindex: true,
  });

  if (!game || game.status !== 'playable') {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <NotFoundPage />
      </div>
    );
  }

  return <GameRunner key={game.id} game={game} onExit={() => navigate(`/games/${game.slug}`)} />;
}
