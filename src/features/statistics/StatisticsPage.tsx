import { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { useAppData } from '@/core/storage/AppDataContext';
import { CATEGORY_IDS, bucketKey, type ScoreRecord } from '@/core/types';
import { categoryNameKey, inputKey, rankKey } from '@/core/i18n/labels';
import { GAME_CATALOG, getGameById } from '@/games/registry';
import { personalBest, scoreRank, recordBucket } from '@/core/scoring/records';
import { formatScore, mean, roundTo } from '@/core/scoring/stats';
import { usePageMeta } from '@/hooks/usePageMeta';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge, Card, EmptyState, Select, Stat } from '@/components/ui/primitives';
import { ButtonLink } from '@/components/ui/Button';

export default function StatisticsPage() {
  const { t, formatDate } = useI18n();
  const { records, favorites } = useAppData();

  const gamesWithRuns = useMemo(
    () => GAME_CATALOG.filter((game) => records.some((record) => record.gameId === game.id)),
    [records],
  );
  const [selectedGameId, setSelectedGameId] = useState(gamesWithRuns[0]?.id ?? GAME_CATALOG[0]?.id ?? 'reaction');
  const selectedGame = getGameById(selectedGameId) ?? GAME_CATALOG[0];

  usePageMeta({
    title: t('seo.statisticsTitle'),
    description: t('seo.statisticsDescription'),
    path: '/statistics',
  });

  const ranked = useMemo(
    () =>
      GAME_CATALOG.map((game) => ({
        game,
        record: personalBest(records.filter((record) => record.rulesVersion === game.rulesVersion), game.id, game.score.direction === 'lower'),
      })).filter((entry): entry is { game: (typeof GAME_CATALOG)[number]; record: ScoreRecord } =>
        Boolean(entry.record),
      ),
    [records],
  );

  const [bucketPreference, setBucketPreference] = useState('');
  const gameRecords = useMemo(
    () =>
      records
        .filter((record) => record.gameId === selectedGameId)
        .sort((a, b) => a.playedAt - b.playedAt),
    [records, selectedGameId],
  );

  const buckets = useMemo(() => {
    const groups = new Map<string, ScoreRecord[]>();
    for (const record of gameRecords) {
      const key = bucketKey(recordBucket(record));
      groups.set(key, [...(groups.get(key) ?? []), record]);
    }
    return [...groups.entries()];
  }, [gameRecords]);
  const chosenBucket = buckets.find(([key]) => key === bucketPreference) ?? buckets[buckets.length - 1];
  const selectedRecords = useMemo(() => chosenBucket?.[1] ?? [], [chosenBucket]);
  const byInput = useMemo(() => {
    const map = new Map<string, ScoreRecord[]>();
    for (const record of selectedRecords) {
      map.set(record.inputMethod, [...(map.get(record.inputMethod) ?? []), record]);
    }
    return [...map.entries()].map(([method, list]) => ({
      method,
      count: list.length,
      best: personalBest(list, selectedGameId, selectedGame?.score.direction === 'lower'),
    }));
  }, [selectedGame?.score.direction, selectedGameId, selectedRecords]);

  const coverage = CATEGORY_IDS.map((category) => {
    const total = GAME_CATALOG.filter((game) => game.category === category).length;
    const attempted = new Set(
      records
        .filter((record) => GAME_CATALOG.find((game) => game.id === record.gameId)?.category === category)
        .map((record) => record.gameId),
    ).size;
    return { category, total, attempted };
  });

  if (records.length === 0) {
    return (
      <div className="animate-fade-in">
        <PageHeader title={t('statistics.title')} subtitle={t('statistics.subtitle')} />
        <EmptyState
          icon={<BarChart3 size={26} />}
          title={t('statistics.noRecords')}
          body={t('statistics.noRecordsBody')}
          action={
            <ButtonLink to="/explore" variant="primary">
              {t('explore.title')}
            </ButtonLink>
          }
        />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader title={t('statistics.title')} subtitle={t('statistics.subtitle')} />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label={t('statistics.plays')} value={records.length} />
        <Stat label={t('statistics.gamesPlayed')} value={`${gamesWithRuns.length}/${GAME_CATALOG.length}`} />
        <Stat label={t('statistics.favorites')} value={favorites.length} />
        <Stat label={t('statistics.bestRanks')} value={ranked.length} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-sm font-semibold">{t('statistics.scoreTrend')}</h2>
            <div className="w-48">
              <Select
                id="stats-game"
                label={t('statistics.selectGame')}
                value={selectedGameId}
                onChange={(event) => { setSelectedGameId(event.target.value); setBucketPreference(''); }}
              >
                {GAME_CATALOG.map((game) => (
                  <option key={game.id} value={game.id}>
                    {t(game.nameKey)}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {buckets.length > 0 ? (
            <div className="mt-3 min-w-0">
              <Select id="stats-bucket" label={t('result.conditions')} value={chosenBucket?.[0] ?? ''} onChange={(event) => setBucketPreference(event.target.value)}>
                {buckets.map(([key, list]) => {
                  const record = list[0]!;
                  const settings = selectedGame?.settings.map((setting) => {
                    const value = record.settings[setting.id];
                    const option = setting.options.find((item) => item.value === value);
                    return `${t(setting.labelKey)}: ${option ? t(option.labelKey) : String(value ?? '—')}`;
                  }).join(' / ');
                  return <option key={key} value={key}>{t(inputKey(record.inputMethod))} / {record.rulesVersion} / {record.durationSec}s / {settings}</option>;
                })}
              </Select>
            </div>
          ) : null}
          {selectedGame ? <TrendChart records={selectedRecords} lowerIsBetter={selectedGame.score.direction === 'lower'} unit={selectedGame.score.unit} /> : null}

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-surface px-2 py-2">
              <div className="text-[11px] text-muted">{t('statistics.avgScore')}</div>
              <div className="text-sm font-semibold tabular">
                {selectedRecords.length ? formatScore(roundTo(mean(selectedRecords.map((r) => r.score)), 2), selectedGame?.score.unit ?? '') : '—'}
              </div>
            </div>
            <div className="rounded-lg bg-surface px-2 py-2">
              <div className="text-[11px] text-muted">{t('statistics.bestScore')}</div>
              <div className="text-sm font-semibold tabular">
                {selectedRecords.length > 0
                  ? formatScore(
                      selectedGame?.score.direction === 'lower'
                        ? Math.min(...selectedRecords.map((r) => r.score))
                        : Math.max(...selectedRecords.map((r) => r.score)),
                      selectedGame?.score.unit ?? '',
                    )
                  : '—'}
              </div>
            </div>
            <div className="rounded-lg bg-surface px-2 py-2">
              <div className="text-[11px] text-muted">{t('statistics.lastPlayed')}</div>
              <div className="text-sm font-semibold">
                {selectedRecords.length > 0
                  ? formatDate(selectedRecords[selectedRecords.length - 1]?.playedAt ?? Date.now(), {
                      month: 'short',
                      day: 'numeric',
                    })
                  : '—'}
              </div>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-muted">{t('statistics.trendNote')}</p>
        </Card>

        <Card className="p-4">
          <h2 className="text-sm font-semibold">{t('statistics.inputBreakdown')}</h2>
          {byInput.length > 0 ? (
            <ul className="mt-2 divide-y divide-line">
              {byInput.map((entry) => (
                <li key={entry.method} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <span>
                    {t(inputKey(entry.method as 'touch'))}
                    <span className="ml-2 text-[11px] text-muted">
                      {t('statistics.runsUnit', { count: entry.count })}
                    </span>
                  </span>
                  <span className="font-medium tabular">
                    {entry.best && selectedGame ? formatScore(entry.best.score, selectedGame.score.unit) : '—'}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-muted">{t('common.noData')}</p>
          )}

          <h2 className="mt-4 text-sm font-semibold">{t('statistics.rankProgress')}</h2>
          {ranked.length > 0 ? (
            <ul className="mt-2 space-y-2">
              {ranked.slice(0, 4).map(({ game, record }) => (
                <li key={game.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate">{t(game.nameKey)}</span>
                  <Badge tone="accent">{t(rankKey(scoreRank(game, record.score)))}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-muted">{t('statistics.noRankData')}</p>
          )}
        </Card>
      </div>

      <Card className="mt-4 p-4">
        <h2 className="text-sm font-semibold">{t('statistics.coverage')}</h2>
        <p className="mt-0.5 text-xs text-muted">{t('statistics.coverageNote')}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {coverage.map(({ category, total, attempted }) => (
            <div key={category} className="flex items-center gap-3">
              <span className="w-24 shrink-0 truncate text-xs">{t(categoryNameKey(category))}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--c-track)' }}>
                <span
                  className="block h-full rounded-full"
                  style={{
                    width: `${total > 0 ? (attempted / total) * 100 : 0}%`,
                    backgroundColor: 'var(--c-accent)',
                  }}
                />
              </span>
              <span className="w-14 shrink-0 text-right text-[11px] tabular text-muted">
                {t('statistics.testsUnit', { count: attempted, total })}
              </span>
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-4 overflow-hidden">
        <h2 className="border-b border-line p-4 text-sm font-semibold">{t('statistics.history')}</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-muted">
                <th className="px-4 py-2 font-medium">{t('leaderboard.game')}</th>
                <th className="px-2 py-2 font-medium">{t('leaderboard.input')}</th>
                <th className="px-2 py-2 text-right font-medium">{t('leaderboard.score')}</th>
                <th className="px-4 py-2 text-right font-medium">{t('leaderboard.playedAt')}</th>
              </tr>
            </thead>
            <tbody>
              {[...records]
                .sort((a, b) => b.playedAt - a.playedAt)
                .slice(0, 10)
                .map((record) => {
                  const game = getGameById(record.gameId);
                  return (
                    <tr key={record.id} className="border-t border-line">
                      <td className="px-4 py-2.5">{game ? t(game.nameKey) : record.gameId}</td>
                      <td className="px-2 py-2.5">{t(inputKey(record.inputMethod))}</td>
                      <td className="px-2 py-2.5 text-right font-medium tabular">
                        {formatScore(record.score, record.unit)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs text-muted">
                        {formatDate(record.playedAt)}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
        <p className="border-t border-line px-4 py-3 text-[11px] text-muted">{t('statistics.localOnlyNote')}</p>
      </Card>
    </div>
  );
}

function TrendChart({
  records,
  lowerIsBetter,
  unit,
}: {
  records: ScoreRecord[];
  lowerIsBetter: boolean;
  unit: string;
}) {
  const { t } = useI18n();
  if (records.length === 0) {
    return (
      <div className="mt-3 grid h-[150px] place-items-center rounded-lg border border-dashed border-line text-xs text-muted">
        {t('common.noData')}
      </div>
    );
  }

  const width = 640;
  const height = 160;
  const padding = 14;
  const values = records.map((record) => record.score);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = records.map((record, index) => {
    const x =
      records.length === 1
        ? width / 2
        : padding + (index / (records.length - 1)) * (width - padding * 2);
    const normalized = (record.score - min) / span;
    const y = lowerIsBetter
      ? padding + normalized * (height - padding * 2)
      : height - padding - normalized * (height - padding * 2);
    return { x, y, record };
  });
  const path = points.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ');

  return (
    <figure className="mt-3">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-40 w-full"
        role="img"
        aria-label={`${t('statistics.scoreTrend')}: ${records.length} runs, best ${lowerIsBetter ? Math.min(...values) : Math.max(...values)} ${unit}`}
      >
        <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="var(--c-line)" />
        <polyline
          points={path}
          fill="none"
          stroke="var(--c-accent)"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map((point) => (
          <circle key={point.record.id} cx={point.x} cy={point.y} r="3.5" fill="var(--c-accent)">
            <title>
              {point.record.score} {unit} · {new Date(point.record.playedAt).toLocaleDateString()}
            </title>
          </circle>
        ))}
      </svg>
      <figcaption className="mt-1 text-[11px] text-muted">
        {records.length} · {formatScore(min, unit)} – {formatScore(max, unit)}
      </figcaption>
    </figure>
  );
}
