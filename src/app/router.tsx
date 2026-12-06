import { createBrowserRouter, Link, isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { useI18n } from '@/core/i18n';
import { ButtonLink } from '@/components/ui/Button';
import { Card } from '@/components/ui/primitives';
import HomePage from '@/features/home/HomePage';
import ExplorePage from '@/features/explore/ExplorePage';
import LeaderboardsPage from '@/features/leaderboards/LeaderboardsPage';
import StatisticsPage from '@/features/statistics/StatisticsPage';
import ProfilePage from '@/features/profile/ProfilePage';
import FavoritesPage from '@/features/favorites/FavoritesPage';
import SettingsPage from '@/features/settings/SettingsPage';
import HelpPage from '@/features/help/HelpPage';
import AboutPage from '@/features/about/AboutPage';
import GameDetailRoute from '@/features/games/GameDetailPage';
import GamePlayPage from '@/features/games/GamePlayPage';
import { NotFoundPage } from '@/features/not-found/NotFoundPage';

function RouteError() {
  const { t } = useI18n();
  const error = useRouteError();
  const status = isRouteErrorResponse(error) ? error.status : null;
  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg p-6">
      <Card className="w-full max-w-md p-6 text-center">
        <p className="text-sm font-semibold text-accent">{status ?? 'ERROR'}</p>
        <h1 className="mt-1 text-xl font-semibold">{t('common.loadError')}</h1>
        <p className="mt-1 text-sm text-muted">{t('common.loadErrorBody')}</p>
        <div className="mt-4 flex justify-center gap-2">
          <ButtonLink to="/" variant="primary">
            {t('common.goHome')}
          </ButtonLink>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex h-11 items-center rounded-control border border-line px-4 text-sm"
          >
            {t('common.tryAgain')}
          </button>
        </div>
        <p className="mt-3 text-[11px] text-muted">
          <Link to="/help" className="hover:underline">
            {t('nav.help')}
          </Link>
        </p>
      </Card>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'explore', element: <ExplorePage /> },
      { path: 'leaderboards', element: <LeaderboardsPage /> },
      { path: 'statistics', element: <StatisticsPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'favorites', element: <FavoritesPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'help', element: <HelpPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'games/:slug', element: <GameDetailRoute /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/games/:slug/play',
    element: <GamePlayPage />,
    errorElement: <RouteError />,
  },
]);
