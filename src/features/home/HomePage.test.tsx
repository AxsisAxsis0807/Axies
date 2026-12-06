import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppDataProvider } from '@/core/storage/AppDataContext';
import { I18nProvider } from '@/core/i18n';
import { ToastProvider } from '@/components/ui/Toast';
import HomePage from '@/features/home/HomePage';

describe('HomePage', () => {
  it('renders the hero, category list and playable catalog count', () => {
    render(
      <AppDataProvider>
        <I18nProvider>
          <ToastProvider>
            <MemoryRouter>
              <HomePage />
            </MemoryRouter>
          </ToastProvider>
        </I18nProvider>
      </AppDataProvider>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: /Play\. Measure\./i }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Reaction Time').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Skill categories').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /Explore tests/i }).length).toBeGreaterThan(0);
    expect(screen.getByText('No runs yet')).toBeInTheDocument();
  });
});
