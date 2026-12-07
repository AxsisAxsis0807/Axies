import { useRef, useState } from 'react';
import { Star } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { useAppData } from '@/core/storage/AppDataContext';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/utils/cn';

export function FavoriteButton({
  gameId,
  gameName,
  className,
  size = 'md',
}: {
  gameId: string;
  gameName: string;
  className?: string;
  size?: 'sm' | 'md';
}) {
  const { favorites, toggleFavorite } = useAppData();
  const { t } = useI18n();
  const { push } = useToast();
  const isFavorite = favorites.includes(gameId);
  const pending = useRef(false);
  const [saving, setSaving] = useState(false);

  return (
    <button
      type="button"
      aria-pressed={isFavorite}
      aria-label={t(isFavorite ? 'card.favoriteRemove' : 'card.favoriteAdd', { name: gameName })}
      title={t(isFavorite ? 'card.favoriteRemove' : 'card.favoriteAdd', { name: gameName })}
      aria-busy={saving}
      disabled={saving}
      onClick={async (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (pending.current) return;
        pending.current = true;
        setSaving(true);
        try {
          const result = await toggleFavorite(gameId);
          push(t(result === 'failed' ? 'toast.storageError' : result === 'added' ? 'toast.favoriteAdded' : 'toast.favoriteRemoved'));
        } finally {
          pending.current = false;
          setSaving(false);
        }
      }}
      className={cn(
        'inline-flex items-center justify-center rounded-control border transition-colors duration-150',
        size === 'sm' ? 'h-8 w-8' : 'h-10 w-10',
        isFavorite
          ? 'border-accent/50 text-accent'
          : 'border-line bg-card/90 text-muted hover:text-ink',
        className,
      )}
      style={
        isFavorite
          ? { backgroundColor: 'color-mix(in srgb, var(--c-accent) 14%, var(--c-card))' }
          : undefined
      }
    >
      <Star
        size={size === 'sm' ? 15 : 17}
        aria-hidden="true"
        fill={isFavorite ? 'currentColor' : 'none'}
      />
    </button>
  );
}
