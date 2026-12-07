import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Github, Menu, Settings as SettingsIcon } from 'lucide-react';
import { PRIMARY_NAV, SECONDARY_NAV, type NavItem } from '@/app/navigation';
import { useI18n } from '@/core/i18n';
import { SITE } from '@/config/site';
import { cn } from '@/utils/cn';
import { Logo, LogoMark } from '@/components/layout/Logo';
import { Modal } from '@/components/ui/Modal';

function SideNavLink({ item }: { item: NavItem }) {
  const { t } = useI18n();
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      title={t(item.labelKey)}
      className={({ isActive }) =>
        cn(
          'group relative flex min-h-10 items-center gap-3 rounded-control px-2.5 text-sm transition-colors duration-150 md:justify-center xl:justify-start',
          isActive
            ? 'bg-surface font-medium text-ink'
            : 'text-muted hover:bg-surface hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={cn(
              'absolute start-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-e-full',
              isActive ? 'bg-accent' : 'bg-transparent',
            )}
            aria-hidden="true"
          />
          <Icon size={18} aria-hidden="true" className="shrink-0" />
          <span className="min-w-0 break-words py-1 md:sr-only xl:not-sr-only">{t(item.labelKey)}</span>
        </>
      )}
    </NavLink>
  );
}

function Footer() {
  const { t } = useI18n();
  return (
    <footer className="mt-12 border-t border-line pt-6 text-xs text-muted">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <LogoMark size={18} />
          <span className="font-semibold tracking-[0.12em] text-ink">AXIES</span>
          <span className="hidden sm:inline">· {t('app.tagline')}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span>{t('common.localOnly')}</span>
          <a
            href={SITE.repoUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1 hover:text-ink"
          >
            <Github size={13} aria-hidden="true" />
            {t('footer.repo')}
          </a>
        </div>
      </div>
      <p className="mt-3 max-w-3xl leading-relaxed">{t('footer.disclaimer')}</p>
      <p className="mt-1">{t('footer.localData')}</p>
    </footer>
  );
}

export function AppShell() {
  const { t } = useI18n();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  return (
    <div className="min-h-dvh md:ps-[76px] xl:ps-[236px]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[60] focus:rounded-control focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-bg"
      >
        {t('common.skipToContent')}
      </a>

      <aside className="fixed inset-y-0 start-0 z-30 hidden w-[76px] flex-col border-e border-line bg-bg px-2 py-4 md:flex xl:w-[236px] xl:px-3">
        <div className="mb-6 flex items-center justify-center px-1 xl:justify-start xl:px-2">
          <div className="xl:hidden">
            <Logo compact />
          </div>
          <div className="hidden xl:block">
            <Logo />
          </div>
        </div>

        <nav aria-label={t('nav.main')} className="flex flex-1 flex-col gap-1 overflow-y-auto no-scrollbar">
          {PRIMARY_NAV.map((item) => (
            <SideNavLink key={item.to} item={item} />
          ))}
          <div className="my-2 border-t border-line" aria-hidden="true" />
          {SECONDARY_NAV.map((item) => (
            <SideNavLink key={item.to} item={item} />
          ))}
        </nav>

        <div className="mt-3 border-t border-line pt-3 text-[10px] leading-relaxed text-muted md:text-center xl:text-start">
          <span className="hidden xl:block">{t('common.guestMode')}</span>
          <span className="block">v0.3.0</span>
        </div>
      </aside>

      <header className="safe-top sticky top-0 z-30 border-b border-line bg-bg px-4 pb-2 pt-2 md:hidden">
        <div className="flex items-center justify-between gap-2">
          <Logo />
          <div className="flex items-center gap-1">
            <Link
              to="/settings"
              aria-label={t('nav.settings')}
              className="inline-flex h-10 w-10 items-center justify-center rounded-control text-muted hover:bg-surface hover:text-ink"
            >
              <SettingsIcon size={19} aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-label={t('nav.openMenu')}
              aria-haspopup="dialog"
              className="inline-flex h-10 w-10 items-center justify-center rounded-control text-muted hover:bg-surface hover:text-ink"
            >
              <Menu size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-content px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-4 md:px-6 md:pb-10 md:pt-8 lg:px-8"
      >
        <Outlet />
        <Footer />
      </main>

      <nav
        aria-label={t('nav.mobile')}
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-bg px-1 pt-1 md:hidden"
      >
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-control px-1 py-1 text-[10px]',
                  isActive ? 'text-accent' : 'text-muted',
                )
              }
            >
              <Icon size={19} aria-hidden="true" />
              <span className="max-w-full break-words text-center leading-tight">{t(item.labelKey)}</span>
            </NavLink>
          );
        })}
      </nav>

      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title={t('nav.more')}>
        <nav aria-label={t('nav.more')} className="grid gap-1">
          {[...PRIMARY_NAV, ...SECONDARY_NAV].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMoreOpen(false)}
                className="flex min-h-[48px] items-center gap-3 rounded-control px-3 text-sm text-ink hover:bg-surface"
              >
                <Icon size={18} aria-hidden="true" className="text-muted" />
                {t(item.labelKey)}
              </Link>
            );
          })}
        </nav>
      </Modal>
    </div>
  );
}
