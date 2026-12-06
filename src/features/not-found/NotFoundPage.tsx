import { Compass } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { usePageMeta } from '@/hooks/usePageMeta';
import { ButtonLink } from '@/components/ui/Button';

export function NotFoundPage() {
  const { t } = useI18n();
  usePageMeta({
    title: `404 — ${t('app.name')}`,
    description: t('common.notFoundBody'),
    path: '/404',
    noindex: true,
  });

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
      <span
        className="text-[64px] font-extrabold leading-none tracking-tight"
        style={{ color: 'var(--c-accent)' }}
        aria-hidden="true"
      >
        404
      </span>
      <h1 className="mt-2 text-xl font-semibold">{t('common.notFoundTitle')}</h1>
      <p className="mt-1 max-w-md text-sm text-muted">{t('common.notFoundBody')}</p>
      <div className="mt-5 flex gap-2">
        <ButtonLink to="/" variant="primary">
          {t('common.goHome')}
        </ButtonLink>
        <ButtonLink to="/explore">
          <Compass size={15} aria-hidden="true" />
          {t('nav.explore')}
        </ButtonLink>
      </div>
    </div>
  );
}

export default NotFoundPage;
