import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Globe2, Info, Trophy, UserRound } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { useAppData } from '@/core/storage/AppDataContext';
import { DIFFICULTIES } from '@/core/types';
import type { Difficulty, ScoreRecord } from '@/core/types';
import { difficultyKey, inputKey, rankKey } from '@/core/i18n/labels';
import { GAME_CATALOG, getGameBySlug } from '@/games/registry';
import { filterRecords, scoreRank, recordBucket, matchesScoreDefinition } from '@/core/scoring/records';
import { formatScore } from '@/core/scoring/stats';
import { isBetter, bucketKey } from '@/core/types';
import { usePageMeta } from '@/hooks/usePageMeta';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge, Card, EmptyState, Select } from '@/components/ui/primitives';
import { ButtonLink } from '@/components/ui/Button';
import { AdSlot } from '@/features/advertisements/AdSlot';

type Period = 'daily' | 'weekly' | 'monthly' | 'all';
type Scope = 'local' | 'world';

export default function LeaderboardsPage() {
  const { t, formatDate, locale } = useI18n();
  const { records } = useAppData();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSlug = searchParams.get('game');
  const initialGame = (initialSlug && getGameBySlug(initialSlug)) || GAME_CATALOG[0];

  const [gameId, setGameId] = useState(initialGame?.id ?? 'reaction');
  const [period, setPeriod] = useState<Period>('all');
  const [scope, setScope] = useState<Scope>('local');
  const [inputMethod, setInputMethod] = useState<string>('all');
  const [difficulty, setDifficulty] = useState<Difficulty | 'all'>('all');
  const [duration, setDuration] = useState<string>('all');
  const [rulesVersion, setRulesVersion] = useState<string>('all');

  const game = GAME_CATALOG.find((item) => item.id === gameId) ?? GAME_CATALOG[0];

  usePageMeta({
    title: t('seo.leaderboardsTitle'),
    description: t('seo.leaderboardsDescription'),
    path: '/leaderboards',
  });

  const gameRecords = useMemo(
    () => records.filter((record) => record.gameId === gameId),
    [gameId, records],
  );

  const durations = useMemo(() => {
    const values = new Set<number>(gameRecords.map((record) => record.durationSec));
    if (game) values.add(game.durationSec);
    return [...values].sort((a, b) => a - b);
  }, [game, gameRecords]);

  const rulesVersions = useMemo(() => {
    const values = new Set<string>(gameRecords.map((record) => record.rulesVersion));
    if (game) values.add(game.rulesVersion);
    return [...values];
  }, [game, gameRecords]);

  const rows = useMemo(() => {
    if (!game) return [] as ScoreRecord[];
    const filtered = filterRecords(records, {
      gameId,
      inputMethod,
      difficulty,
      rulesVersion,
      durationSec: duration === 'all' ? 'all' : Number(duration),
      period,
    });
    const buckets = new Map<string, ScoreRecord>();
    for (const record of filtered) {
      if (!matchesScoreDefinition(game, record)) continue;
      const key = bucketKey(recordBucket(record));
      const existing = buckets.get(key);
      if (!existing || isBetter(record.score, existing.score, game.score.direction === 'lower') || (record.score === existing.score && record.playedAt < existing.playedAt)) {
        buckets.set(key, record);
      }
    }
    return [...buckets.values()].sort((a, b) => bucketKey(recordBucket(a)).localeCompare(bucketKey(recordBucket(b))));
  }, [difficulty, duration, game, gameId, inputMethod, period, records, rulesVersion]);

  if (!game) {
    return <EmptyState title={t('explore.emptyTitle')} body={t('explore.emptyBody')} />;
  }

  const updateGame = (id: string) => {
    setGameId(id);
    const next = GAME_CATALOG.find((item) => item.id === id);
    if (next) setSearchParams({ game: next.slug }, { replace: true });
    setInputMethod('all');
    setDifficulty('all');
    setDuration('all');
    setRulesVersion('all');
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title={t('leaderboard.title')}
        subtitle={t('leaderboard.subtitle')}
        actions={<Badge tone="accent">{t('leaderboard.bestPerUser')}</Badge>}
      />

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select id="lb-game" label={t('leaderboard.game')} value={gameId} onChange={(event) => updateGame(event.target.value)}>
            {GAME_CATALOG.map((item) => (
              <option key={item.id} value={item.id}>
                {t(item.nameKey)}
              </option>
            ))}
          </Select>
          <Select id="lb-input" label={t('leaderboard.input')} value={inputMethod} onChange={(event) => setInputMethod(event.target.value)}>
            <option value="all">{t('common.all')}</option>
            {game.inputs.map((input) => (
              <option key={input} value={input}>
                {t(inputKey(input))}
              </option>
            ))}
            <option value="mixed">{t('input.mixed')}</option>
            <option value="unknown">{t('input.unknown')}</option>
          </Select>
          <Select id="lb-difficulty" label={t('leaderboard.difficulty')} value={difficulty} onChange={(event) => setDifficulty(event.target.value as Difficulty | 'all')}>
            <option value="all">{t('common.all')}</option>
            {DIFFICULTIES.map((item) => (
              <option key={item} value={item}>
                {t(difficultyKey(item))}
              </option>
            ))}
          </Select>
          <Select id="lb-duration" label={t('leaderboard.duration')} value={duration} onChange={(event) => setDuration(event.target.value)}>
            <option value="all">{t('common.all')}</option>
            {durations.map((value) => (
              <option key={value} value={value}>
                {value}s
              </option>
            ))}
          </Select>
          <Select id="lb-rules" label={t('leaderboard.rulesVersion')} value={rulesVersion} onChange={(event) => setRulesVersion(event.target.value)}>
            <option value="all">{t('common.all')}</option>
            {rulesVersions.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
          <Select id="lb-period" label={t('leaderboard.period')} value={period} onChange={(event) => setPeriod(event.target.value as Period)}>
            <option value="daily">{t('leaderboard.daily')}</option>
            <option value="weekly">{t('leaderboard.weekly')}</option>
            <option value="monthly">{t('leaderboard.monthly')}</option>
            <option value="all">{t('leaderboard.allTime')}</option>
          </Select>
          <div className="sm:col-span-2">
            <span className="mb-1.5 block text-xs font-medium text-muted">{t('leaderboard.scope')}</span>
            <div className="flex gap-1 rounded-control border border-line bg-bg p-1">
              <button
                type="button"
                onClick={() => setScope('local')}
                aria-pressed={scope === 'local'}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md text-xs font-medium"
                style={{
                  backgroundColor: scope === 'local' ? 'var(--c-card)' : 'transparent',
                  color: scope === 'local' ? 'var(--c-ink)' : 'var(--c-muted)',
                }}
              >
                <UserRound size={14} aria-hidden="true" />
                {t('leaderboard.scopeLocal')}
              </button>
              <button
                type="button"
                onClick={() => setScope('world')}
                aria-pressed={scope === 'world'}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md text-xs font-medium"
                style={{
                  backgroundColor: scope === 'world' ? 'var(--c-card)' : 'transparent',
                  color: scope === 'world' ? 'var(--c-ink)' : 'var(--c-muted)',
                }}
              >
                <Globe2 size={14} aria-hidden="true" />
                {t('leaderboard.scopeWorld')}
              </button>
            </div>
          </div>
        </div>
      </Card>

      <div className="mt-4">
        {scope === 'world' ? (
          <Card className="p-6">
            <div className="flex flex-col items-center gap-2 text-center">
              <Globe2 size={26} className="text-muted" aria-hidden="true" />
              <h2 className="text-lg font-semibold">{t('leaderboard.worldTitle')}</h2>
              <p className="max-w-lg text-sm text-muted">{t('leaderboard.worldBody')}</p>
            </div>
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-4">
              <div className="flex items-center gap-2">
                <Trophy size={17} style={{ color: game.accent }} aria-hidden="true" />
                <h2 className="text-sm font-semibold">{t(game.nameKey)}</h2>
                <Badge>{game.score.direction === 'lower' ? '↓' : '↑'} {game.score.unit}</Badge>
              </div>
              <ButtonLink to={`/games/${game.slug}`} size="sm">
                {t('leaderboard.viewGame')}
              </ButtonLink>
            </div>

            {rows.length === 0 ? (
              <div className="p-6">
                <EmptyState title={t('leaderboard.emptyTitle')} body={t('leaderboard.emptyBody')} />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-sm">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-wider text-muted">
                      <th className="px-4 py-2 font-medium">{t('common.rank')}</th>
                      <th className="px-2 py-2 font-medium">{t('leaderboard.input')}</th>
                      <th className="px-2 py-2 font-medium">{t('leaderboard.difficulty')}</th>
                      <th className="px-2 py-2 font-medium">{t('leaderboard.duration')}</th>
                      <th className="px-2 py-2 font-medium">{t('leaderboard.rulesVersion')}</th>
                      <th className="px-2 py-2 font-medium">{t('common.gameSettings')}</th>
                      <th className="px-2 py-2 text-right font-medium">{t('leaderboard.score')}</th>
                      <th className="px-4 py-2 text-right font-medium">{t('leaderboard.playedAt')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((record) => (
                      <tr key={record.id} className="border-t border-line">
                        <td className="px-4 py-3">
                          {record.rulesVersion === game.rulesVersion ? t(rankKey(scoreRank(game, record.score))) : '—'}
                        </td>
                        <td className="px-2 py-3">{t(inputKey(record.inputMethod))}</td>
                        <td className="px-2 py-3">{t(difficultyKey(record.difficulty))}</td>
                        <td className="px-2 py-3 tabular">{record.durationSec}s</td>
                        <td className="px-2 py-3">{record.rulesVersion}</td>
                        <td className="px-2 py-3 text-xs">{game.settings.map((setting) => {
                          const value = record.settings[setting.id];
                          const option = setting.options.find((item) => item.value === value);
                          return <div key={setting.id}>{t(setting.labelKey)}: {option ? t(option.labelKey) : String(value ?? '—')}</div>;
                        })}</td>
                        <td className="px-2 py-3 text-right">
                          <span className="font-semibold tabular">{formatScore(record.score, record.unit, locale)}</span>
                        </td>
                        <td className="px-4 py-3 text-right text-xs text-muted">
                          {formatDate(record.playedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="space-y-1.5 border-t border-line bg-surface/40 px-4 py-3 text-[11px] leading-relaxed text-muted">
              <p className="flex items-start gap-1.5">
                <Info size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                {t('leaderboard.localNote')}
              </p>
              <p>{t('leaderboard.localRowsNote')}</p>
              <p>{t('leaderboard.provisionalNote')}</p>
              <p>
                {t('leaderboard.rankExplain')}{' '}
                <Link to="/help" className="text-accent hover:underline">
                  {t('common.learnMore')}
                </Link>
              </p>
            </div>
          </Card>
        )}
      </div>

      <AdSlot slot="leaderboards" />
    </div>
  );
}
