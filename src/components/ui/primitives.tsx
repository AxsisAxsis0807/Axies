import type { ReactNode, SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';

export function Card({
  children,
  className,
  as: Tag = 'div',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'article' | 'section' | 'li';
}) {
  return <Tag className={cn('min-w-0 rounded-card border border-line bg-card', className)}>{children}</Tag>;
}

type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

const BADGE_TONES: Record<BadgeTone, { color: string; background: string; border: string }> = {
  neutral: {
    color: 'var(--c-muted)',
    background: 'color-mix(in srgb, var(--c-muted) 12%, transparent)',
    border: 'color-mix(in srgb, var(--c-muted) 28%, transparent)',
  },
  accent: {
    color: 'var(--c-accent)',
    background: 'color-mix(in srgb, var(--c-accent) 14%, transparent)',
    border: 'color-mix(in srgb, var(--c-accent) 34%, transparent)',
  },
  success: {
    color: 'var(--c-success)',
    background: 'color-mix(in srgb, var(--c-success) 14%, transparent)',
    border: 'color-mix(in srgb, var(--c-success) 32%, transparent)',
  },
  warning: {
    color: 'var(--c-warning)',
    background: 'color-mix(in srgb, var(--c-warning) 16%, transparent)',
    border: 'color-mix(in srgb, var(--c-warning) 34%, transparent)',
  },
  danger: {
    color: 'var(--c-danger)',
    background: 'color-mix(in srgb, var(--c-danger) 14%, transparent)',
    border: 'color-mix(in srgb, var(--c-danger) 32%, transparent)',
  },
};

export function Badge({
  children,
  tone = 'neutral',
  className,
  title,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
  title?: string;
}) {
  const palette = BADGE_TONES[tone];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-5',
        className,
      )}
      style={{ color: palette.color, backgroundColor: palette.background, borderColor: palette.border }}
      title={title}
    >
      {children}
    </span>
  );
}

export function Stat({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('rounded-card border border-line bg-card p-4', className)}>
      <div className="text-xs font-medium uppercase tracking-wider text-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular text-ink">{value}</div>
      {hint ? <div className="mt-1 text-xs text-muted">{hint}</div> : null}
    </div>
  );
}

export function ProgressBar({
  value,
  label,
  className,
  tone = 'accent',
}: {
  /** 0..1 */
  value: number;
  label?: string;
  className?: string;
  tone?: 'accent' | 'success';
}) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-track', className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-label={label}
      style={{ backgroundColor: 'var(--c-track)' }}
    >
      <div
        className="h-full rounded-full transition-[width] duration-150"
        style={{ width: `${percent}%`, backgroundColor: tone === 'accent' ? 'var(--c-accent)' : 'var(--c-success)' }}
      />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-surface', className)} aria-hidden="true" />;
}

export function Select({
  label,
  id,
  children,
  className,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string; id: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-xs font-medium text-muted">
        {label}
      </label>
      <div className="relative min-w-0">
        <select
          id={id}
          className={cn(
            'h-11 min-w-0 w-full max-w-full appearance-none rounded-control border border-line bg-card ps-3 pe-9 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
            className,
          )}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-muted"
        />
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-card border border-dashed border-line bg-surface/50 px-6 py-12 text-center',
        className,
      )}
    >
      {icon ? <div className="text-muted">{icon}</div> : null}
      <h3 className="text-base font-semibold">{title}</h3>
      {body ? <p className="max-w-md text-sm text-muted">{body}</p> : null}
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-3 flex flex-wrap items-end justify-between gap-2', className)}>
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {subtitle ? <p className="mt-0.5 text-sm text-muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
