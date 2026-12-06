import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppDataProvider } from '@/core/storage/AppDataContext';
import { I18nProvider, translate } from '@/core/i18n';
import { ToastProvider } from '@/components/ui/Toast';
import { GAME_CATALOG } from '@/games/registry';
import HomePage from '@/features/home/HomePage';

function renderHome() {
  return render(
    <AppDataProvider>
      <I18nProvider>
        <ToastProvider>
          <MemoryRouter><HomePage /></MemoryRouter>
        </ToastProvider>
      </I18nProvider>
    </AppDataProvider>,
  );
}

describe('HomePage', () => {
  it('shows every playable game under its category without opening a folder', () => {
    renderHome();
    expect(screen.getByRole('heading', { level: 1, name: 'Pick a game' })).toBeInTheDocument();
    for (const game of GAME_CATALOG.filter((item) => item.status === 'playable')) {
      const region = screen.getByRole('region', { name: translate('en', `category.${game.category}.name`) });
      const tile = within(region).getByRole('link', { name: translate('en', game.nameKey), exact: true });
      expect(tile).toHaveAttribute('href', `/games/${game.slug}/play`);
    }
  });

  it('filters visible games by search and restores the catalog on clearing', () => {
    renderHome();
    const search = screen.getByRole('searchbox', { name: 'Search games' });
    fireEvent.change(search, { target: { value: 'reaction time' } });
    expect(screen.getByRole('link', { name: 'Reaction Time', exact: true })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Beat Accuracy', exact: true })).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'zz-no-such-game' } });
    expect(screen.getByRole('status')).toBeInTheDocument();
    fireEvent.change(search, { target: { value: '' } });
    expect(screen.getByRole('link', { name: 'Beat Accuracy', exact: true })).toBeInTheDocument();
  });
});
