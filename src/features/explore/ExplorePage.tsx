import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Star } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { useAppData } from '@/core/storage/AppDataContext';
import { CATEGORY_IDS, DIFFICULTIES, DEVICE_CLASSES, INPUT_METHODS } from '@/core/types';
import type { CategoryId, DeviceClass, Difficulty, InputMethod } from '@/core/types';
import { categoryNameKey, deviceKey, difficultyKey, inputKey } from '@/core/i18n/labels';
import { GAME_CATALOG } from '@/games/registry';
import { usePageMeta } from '@/hooks/usePageMeta';
import { QuickGameCard } from '@/components/games/QuickGameCard';
import { Button } from '@/components/ui/Button';
import { EmptyState, Select } from '@/components/ui/primitives';
import { PageHeader } from '@/components/ui/PageHeader';
import { AdSlot } from '@/features/advertisements/AdSlot';

type DurationFilter = 'all' | 'short' | 'medium' | 'long';
type PlayedFilter = 'all' | 'played' | 'unplayed';
type SortOption = 'name' | 'newest' | 'popular';

const ALL = 'all';

export default function ExplorePage() {
  const { t } = useI18n();
  const { records, favorites } = useAppData();
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get('category');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryId | typeof ALL>(
    CATEGORY_IDS.includes(initialCategory as CategoryId) ? (initialCategory as CategoryId) : ALL,
  );
  const [difficulty, setDifficulty] = useState<Difficulty | typeof ALL>(ALL);
  const [device, setDevice] = useState<DeviceClass | typeof ALL>(ALL);
  const [input, setInput] = useState<InputMethod | typeof ALL>(ALL);
  const [duration, setDuration] = useState<DurationFilter>('all');
  const [played, setPlayed] = useState<PlayedFilter>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState<SortOption>('name');

  usePageMeta({
    title: t('seo.exploreTitle'),
    description: t('seo.exploreDescription'),
    path: '/explore',
  });

  const playedIds = useMemo(() => new Set(records.map((record) => record.gameId)), [records]);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const result = GAME_CATALOG.filter((game) => {
      if (category !== ALL && game.category !== category) return false;
      if (difficulty !== ALL && game.difficulty !== difficulty) return false;
      if (device !== ALL && !game.devices.includes(device)) return false;
      if (input !== ALL && !game.inputs.includes(input)) return false;
      if (duration === 'short' && game.durationSec >= 30) return false;
      if (duration === 'medium' && (game.durationSec < 30 || game.durationSec > 60)) return false;
      if (duration === 'long' && game.durationSec <= 60) return false;
      if (played === 'played' && !playedIds.has(game.id)) return false;
      if (played === 'unplayed' && playedIds.has(game.id)) return false;
      if (favoritesOnly && !favorites.includes(game.id)) return false;
      if (normalizedQuery) {
        const haystack = [t(game.nameKey), t(game.descriptionKey), t(game.taglineKey), ...game.tags]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });

    if (sort === 'name') {
      result.sort((a, b) => t(a.nameKey).localeCompare(t(b.nameKey)));
    } else if (sort === 'newest') {
      result.sort((a, b) => b.addedAt.localeCompare(a.addedAt) || a.id.localeCompare(b.id));
    }
    return result;
  }, [
    category,
    device,
    difficulty,
    duration,
    favorites,
    favoritesOnly,
    input,
    played,
    playedIds,
    query,
    sort,
    t,
  ]);

  const reset = () => {
    setQuery('');
    setCategory(ALL);
    setDifficulty(ALL);
    setDevice(ALL);
    setInput(ALL);
    setDuration('all');
    setPlayed('all');
    setFavoritesOnly(false);
    setSort('name');
  };

  const hasFilters =
    query !== '' ||
    category !== ALL ||
    difficulty !== ALL ||
    device !== ALL ||
    input !== ALL ||
    duration !== 'all' ||
    played !== 'all' ||
    favoritesOnly;

  return (
    <div className="animate-fade-in">
      <PageHeader title={t('explore.title')} subtitle={t('explore.subtitle')} />

      <div className="rounded-card border border-line bg-card p-4">
        <div className="relative">
          <Search
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('library.search')}
            aria-label={t('library.search')}
            className="h-12 w-full rounded-control border border-line bg-bg pl-10 pr-3 text-sm text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          />
        </div>

        <details className="mt-3">
          <summary className="cursor-pointer rounded-control py-2 text-sm font-medium text-ink">{t('library.advanced')}</summary>
          <div className="mt-2 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Select id="filter-category" label={t('explore.category')} value={category} onChange={(event) => setCategory(event.target.value as CategoryId | typeof ALL)}>
            <option value={ALL}>{t('common.all')}</option>
            {CATEGORY_IDS.map((item) => (
              <option key={item} value={item}>
                {t(categoryNameKey(item))}
              </option>
            ))}
          </Select>
          <Select id="filter-difficulty" label={t('explore.difficulty')} value={difficulty} onChange={(event) => setDifficulty(event.target.value as Difficulty | typeof ALL)}>
            <option value={ALL}>{t('common.all')}</option>
            {DIFFICULTIES.map((item) => (
              <option key={item} value={item}>
                {t(difficultyKey(item))}
              </option>
            ))}
          </Select>
          <Select id="filter-device" label={t('explore.device')} value={device} onChange={(event) => setDevice(event.target.value as DeviceClass | typeof ALL)}>
            <option value={ALL}>{t('common.all')}</option>
            {DEVICE_CLASSES.map((item) => (
              <option key={item} value={item}>
                {t(deviceKey(item))}
              </option>
            ))}
          </Select>
          <Select id="filter-input" label={t('explore.input')} value={input} onChange={(event) => setInput(event.target.value as InputMethod | typeof ALL)}>
            <option value={ALL}>{t('common.all')}</option>
            {INPUT_METHODS.map((item) => (
              <option key={item} value={item}>
                {t(inputKey(item))}
              </option>
            ))}
          </Select>
          <Select id="filter-duration" label={t('explore.duration')} value={duration} onChange={(event) => setDuration(event.target.value as DurationFilter)}>
            <option value="all">{t('common.all')}</option>
            <option value="short">{t('explore.durationShort')}</option>
            <option value="medium">{t('explore.durationMedium')}</option>
            <option value="long">{t('explore.durationLong')}</option>
          </Select>
          <Select id="filter-played" label={t('explore.played')} value={played} onChange={(event) => setPlayed(event.target.value as PlayedFilter)}>
            <option value="all">{t('explore.playedAll')}</option>
            <option value="played">{t('explore.playedOnly')}</option>
            <option value="unplayed">{t('explore.playedNot')}</option>
          </Select>
          <Select id="filter-sort" label={t('explore.sort')} value={sort} onChange={(event) => setSort(event.target.value as SortOption)}>
            <option value="name">{t('explore.sortName')}</option>
            <option value="newest">{t('explore.sortNewest')}</option>
            <option value="popular" disabled>
              {t('explore.sortPopular')}
            </option>
          </Select>
          <div className="flex items-end">
            <Button
              onClick={() => setFavoritesOnly((value) => !value)}
              aria-pressed={favoritesOnly}
              variant={favoritesOnly ? 'primary' : 'secondary'}
              className="w-full"
            >
              <Star size={15} aria-hidden="true" fill={favoritesOnly ? 'currentColor' : 'none'} />
              {t('explore.favoritesOnly')}
            </Button>
          </div>
        </div>

        </details>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal size={13} aria-hidden="true" />
            {t('explore.resultsCount', { count: filtered.length })}
            {sort === 'popular' ? ` · ${t('explore.sortPopularNote')}` : ''}
          </span>
          {hasFilters ? (
            <button type="button" onClick={reset} className="font-medium text-accent hover:underline">
              {t('explore.resetFilters')}
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-5">
        {filtered.length > 0 ? (
          <div className="space-y-6">
            {CATEGORY_IDS.map((item) => {
              const games = filtered.filter((game) => game.category === item);
              if (games.length === 0) return null;
              return (
                <section key={item} aria-labelledby={`explore-${item}`}>
                  <h2 id={`explore-${item}`} className="mb-2 text-lg font-semibold">{t(categoryNameKey(item))}</h2>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {games.map((game) => <QuickGameCard key={game.id} game={game} />)}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={<Search size={24} />}
            title={t('explore.emptyTitle')}
            body={t('explore.emptyBody')}
            action={<Button onClick={reset}>{t('explore.resetFilters')}</Button>}
          />
        )}
      </div>

      <AdSlot slot="explore" />
    </div>
  );
}
