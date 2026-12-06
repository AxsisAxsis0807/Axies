import type { CategoryId } from '@/core/types';
import {
  Crosshair,
  Eye,
  Flag,
  Grid2x2,
  Keyboard,
  Music4,
  Route,
  Shapes,
  Swords,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/core/i18n';
import { categoryDescKey, categoryNameKey } from '@/core/i18n/labels';
import { CATEGORY_META } from '@/games/registry';
import { cn } from '@/utils/cn';

export const CATEGORY_ICONS: Record<CategoryId, LucideIcon> = {
  GENERAL: Zap,
  AIM: Crosshair,
  RHYTHM: Music4,
  MEMORY: Grid2x2,
  FIGHTING: Swords,
  RACING: Flag,
  STRATEGY: Route,
  INPUT: Keyboard,
  AWARENESS: Eye,
  PUZZLE: Shapes,
};

export function CategoryIcon({
  category,
  size = 18,
  className,
}: {
  category: CategoryId;
  size?: number;
  className?: string;
}) {
  const Icon = CATEGORY_ICONS[category];
  return <Icon size={size} className={className} aria-hidden="true" />;
}

export function CategoryCard({ category, count }: { category: CategoryId; count: number }) {
  const { t } = useI18n();
  const meta = CATEGORY_META[category];
  const Icon = CATEGORY_ICONS[category];

  return (
    <Link
      to={`/explore?category=${category}`}
      className={cn(
        'group relative flex min-h-[86px] flex-col justify-between overflow-hidden rounded-card border border-line bg-card p-3.5 transition-colors duration-150 hover:border-accent/60',
      )}
    >
      <span
        className="absolute inset-y-0 left-0 w-[3px]"
        style={{ backgroundColor: meta.accent }}
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-2">
        <Icon size={20} style={{ color: meta.accent }} aria-hidden="true" />
        <span className="text-[11px] tabular text-muted">{count}</span>
      </div>
      <div>
        <div className="text-sm font-semibold text-ink">{t(categoryNameKey(category))}</div>
        <div className="mt-0.5 line-clamp-1 text-[11px] text-muted">
          {t(categoryDescKey(category))}
        </div>
      </div>
    </Link>
  );
}
