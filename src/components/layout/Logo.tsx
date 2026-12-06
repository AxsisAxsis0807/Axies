import { Link } from 'react-router-dom';
import { useI18n } from '@/core/i18n';
import { cn } from '@/utils/cn';

export function LogoMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path
        d="M32 8v48M8 32h48M15 15l34 34M49 15L15 49"
        stroke="var(--c-accent)"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle cx="32" cy="32" r="9" fill="var(--c-bg)" stroke="var(--c-accent2)" strokeWidth="4" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2 rounded-control focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      aria-label={`${t('app.name')} — ${t('nav.home')}`}
    >
      <LogoMark size={compact ? 26 : 28} />
      {compact ? null : (
        <span className="flex flex-col leading-none">
          <span className="text-[19px] font-extrabold tracking-[-0.04em] text-ink">AXIES</span>
          <span className="mt-0.5 text-[9px] font-semibold tracking-[0.16em] text-muted">
            SKILL LAB
          </span>
        </span>
      )}
    </Link>
  );
}

export function LogoFull({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-col', className)}>
      <span className="text-lg font-extrabold tracking-[-0.04em] text-ink">AXIES</span>
      <span className="text-[9px] font-semibold tracking-[0.18em] text-muted">SKILL LAB</span>
    </div>
  );
}
