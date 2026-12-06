import { Github } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { SITE } from '@/config/site';
import { usePageMeta } from '@/hooks/usePageMeta';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/primitives';
import { ButtonLink } from '@/components/ui/Button';

export default function HelpPage() {
  const { t } = useI18n();
  usePageMeta({
    title: t('seo.helpTitle'),
    description: t('seo.helpDescription'),
    path: '/help',
  });

  const sections = [
    { title: t('help.gettingStarted'), body: t('help.gettingStartedBody') },
    { title: t('help.rankingTitle'), body: t('help.rankingBody') },
    { title: t('help.provisionalTitle'), body: t('help.provisionalBody') },
    { title: t('help.accuracyTitle'), body: t('help.accuracyBody') },
    { title: t('help.dataTitle'), body: t('help.dataBody') },
    { title: t('help.devicesTitle'), body: t('help.devicesBody') },
    { title: t('help.adsTitle'), body: t('help.adsBody') },
  ];

  const faqs = [
    { question: t('help.faqAccountQ'), answer: t('help.faqAccountA') },
    { question: t('help.faqRankQ'), answer: t('help.faqRankA') },
    { question: t('help.faqWrongScoreQ'), answer: t('help.faqWrongScoreA') },
    { question: t('help.faqGamepadQ'), answer: t('help.faqGamepadA') },
  ];

  return (
    <div className="animate-fade-in">
      <PageHeader title={t('help.title')} subtitle={t('help.subtitle')} />

      <div className="grid gap-3 md:grid-cols-2">
        {sections.map((section) => (
          <Card key={section.title} className="p-4">
            <h2 className="text-sm font-semibold">{section.title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">{section.body}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-4 p-4">
        <h2 className="text-sm font-semibold">{t('help.faq')}</h2>
        <div className="mt-2 divide-y divide-line">
          {faqs.map((faq) => (
            <details key={faq.question} className="group py-2">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-1 text-sm font-medium">
                {faq.question}
                <span className="text-muted transition-transform group-open:rotate-45" aria-hidden="true">
                  +
                </span>
              </summary>
              <p className="pb-1 pt-1 text-xs leading-relaxed text-muted">{faq.answer}</p>
            </details>
          ))}
        </div>
      </Card>

      <Card className="mt-4 flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="text-sm font-semibold">{t('help.contactTitle')}</h2>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted">{t('help.contactBody')}</p>
        </div>
        <a
          href={`${SITE.repoUrl}/issues`}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex h-11 items-center gap-2 rounded-control border border-line bg-card px-4 text-sm text-ink hover:border-accent"
        >
          <Github size={16} aria-hidden="true" />
          {t('help.contactCta')}
        </a>
      </Card>

      <div className="mt-4">
        <ButtonLink to="/about">{t('nav.about')}</ButtonLink>
      </div>
    </div>
  );
}
