import { useI18n } from '@/core/i18n';
import { SITE } from '@/config/site';
import { cn } from '@/utils/cn';

export type AdSlotName = 'home' | 'explore' | 'result' | 'leaderboards';

/**
 * Reserved advertising container.
 *
 * No ad network is loaded in this build and this component must never be rendered inside a
 * game run. A future integration (e.g. Ninja AdMax) mounts its script into the container with
 * the matching `data-ad-slot` attribute and must keep the reserved height to prevent layout
 * shift. See AD_INTEGRATION.md for the integration contract and rules.
 */
export function AdSlot({ slot, className }: { slot: AdSlotName; className?: string }) {
  const { t } = useI18n();

  // Production renders nothing until a real ad integration is added.
  if (!import.meta.env.DEV && !SITE.adsEnabled) return null;

  return (
    <aside
      className={cn(
        'mt-8 flex min-h-[90px] w-full items-center justify-center rounded-card border border-dashed border-line bg-surface/40 px-4 py-4 text-center text-[11px] text-muted',
        className,
      )}
      data-ad-slot={slot}
      aria-label={t('ad.label')}
    >
      <span>
        {t('ad.label')} · {t('ad.placeholder')}
      </span>
    </aside>
  );
}
