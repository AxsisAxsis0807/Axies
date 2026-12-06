import { CheckCircle2, Github } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { SITE } from '@/config/site';
import { usePageMeta } from '@/hooks/usePageMeta';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge, Card } from '@/components/ui/primitives';
import { LogoMark } from '@/components/layout/Logo';

export default function AboutPage() {
  const { t } = useI18n();
  usePageMeta({
    title: t('seo.aboutTitle'),
    description: t('seo.aboutDescription'),
    path: '/about',
  });

  const principles = [t('about.p1'), t('about.p2'), t('about.p3'), t('about.p4')];

  return (
    <div className="animate-fade-in">
      <PageHeader title={t('about.title')} subtitle={t('about.subtitle')} />

      <Card className="relative overflow-hidden p-6">
        <div
          className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full opacity-20 blur-3xl"
          style={{ backgroundColor: 'var(--c-accent)' }}
          aria-hidden="true"
        />
        <div className="flex items-center gap-3">
          <LogoMark size={36} />
          <div>
            <div className="text-lg font-extrabold tracking-tight">AXIES</div>
            <div className="text-[10px] font-semibold tracking-[0.2em] text-muted">
              {t('app.tagline')}
            </div>
          </div>
          <Badge tone="accent" className="ml-auto">
            v0.3.0
          </Badge>
        </div>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">{t('about.missionBody')}</p>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-sm font-semibold">{t('about.principlesTitle')}</h2>
          <ul className="mt-3 space-y-2.5">
            {principles.map((principle) => (
              <li key={principle} className="flex items-start gap-2 text-sm">
                <CheckCircle2
                  size={16}
                  className="mt-0.5 shrink-0"
                  style={{ color: 'var(--c-success)' }}
                  aria-hidden="true"
                />
                <span className="leading-relaxed">{principle}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold">{t('about.techTitle')}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t('about.techBody')}</p>
          <h2 className="mt-4 text-sm font-semibold">{t('about.statusTitle')}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t('about.statusBody')}</p>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold">{t('about.creditsTitle')}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t('about.creditsBody')}</p>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold">{t('home.methodology')}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t('home.methodologyBody')}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t('game.accuracyNote')}</p>
          <a
            href={SITE.repoUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-4 inline-flex h-11 items-center gap-2 rounded-control border border-line bg-surface px-4 text-sm hover:border-accent"
          >
            <Github size={16} aria-hidden="true" />
            {t('about.repoLabel')}
          </a>
        </Card>
      </div>
    </div>
  );
}
