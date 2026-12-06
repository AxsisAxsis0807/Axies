import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Info, Play, Trophy } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { useAppData } from '@/core/storage/AppDataContext';
import { categoryNameKey, deviceKey, difficultyKey, inputKey, rankKey, recordConditionLabel } from '@/core/i18n/labels';
import { CATEGORY_META, GAME_CATALOG, getGameBySlug, resolveSettings } from '@/games/registry';
import type { GameDefinition } from '@/games/registry';
import { latestConditionBest, scoreRank } from '@/core/scoring/records';
import { formatDurationSeconds, formatScore } from '@/core/scoring/stats';
import { usePageMeta } from '@/hooks/usePageMeta';
import { PageHeader, Breadcrumbs } from '@/components/ui/PageHeader';
import { Badge, Card } from '@/components/ui/primitives';
import { ButtonLink } from '@/components/ui/Button';
import { GameArt } from '@/components/games/GameArt';
import { GameCard } from '@/components/games/GameCard';
import { FavoriteButton } from '@/components/games/FavoriteButton';
import { NotFoundPage } from '@/features/not-found/NotFoundPage';

export default function GameDetailRoute() {
  const { slug } = useParams();
  const game = slug ? getGameBySlug(slug) : undefined;
  if (!game) return <NotFoundPage />;
  return <GameDetailPage game={game} />;
}

function GameDetailPage({ game }: { game: GameDefinition }) {
  const { t } = useI18n();
  const { records, settings } = useAppData();
  const pb = latestConditionBest(game, records);
  const rank = pb ? scoreRank(game, pb.score) : 'UNRANKED';
  const runs = records.filter((record) => record.gameId === game.id).length;
  const resolved = resolveSettings(game, settings.gameSettings[game.id]);
  const related = GAME_CATALOG.filter(
    (item) => item.id !== game.id && (item.category === game.category || item.difficulty === game.difficulty),
  ).slice(0, 3);
  const playable = game.status === 'playable';

  usePageMeta({
    title: `${t(game.nameKey)} ${t('seo.gameSuffix')}`,
    description: t(game.descriptionKey),
    path: `/games/${game.slug}`,
  });

  return (
    <div className="animate-fade-in">
      <Breadcrumbs items={[{ label: t('nav.explore'), to: '/explore' }, { label: t(game.nameKey) }]} />
      <PageHeader
        eyebrow={t('game.detailEyebrow')}
        title={t(game.nameKey)}
        subtitle={t(game.taglineKey)}
        actions={
          <>
            <FavoriteButton gameId={game.id} gameName={t(game.nameKey)} />
            {playable ? (
              <ButtonLink to={`/games/${game.slug}/play`} variant="primary" size="lg">
                <Play size={17} aria-hidden="true" />
                {t('game.start')}
              </ButtonLink>
            ) : (
              <Badge tone="warning">{t('common.comingSoon')}</Badge>
            )}
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card className="overflow-hidden">
          <GameArt game={game} className="h-40 w-full sm:h-48" glyphClassName="text-7xl" />
          <div className="space-y-4 p-5">
            <p className="text-sm leading-relaxed text-ink">{t(game.descriptionKey)}</p>
            <div className="flex flex-wrap gap-1.5">
              <Badge tone="accent">{t(categoryNameKey(game.category))}</Badge>
              <Badge>{t(difficultyKey(game.difficulty))}</Badge>
              <Badge>{formatDurationSeconds(game.durationSec)}</Badge>
              {game.inputs.map((input) => (
                <Badge key={input}>{t(inputKey(input))}</Badge>
              ))}
              {game.devices.map((device) => (
                <Badge key={device}>{t(deviceKey(device))}</Badge>
              ))}
            </div>

            <div className="rounded-control bg-surface p-3.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                {t('game.rulesTitle')}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed">{t(game.rulesKey)}</p>
            </div>

            {game.settings.length > 0 ? (
              <div>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                  {t('game.settingsTitle')}
                </h2>
                <div className="grid gap-2 sm:grid-cols-2">
                  {game.settings.map((setting) => {
                    const option = setting.options.find(
                      (candidate) => candidate.value === resolved[setting.id],
                    );
                    return (
                      <div key={setting.id} className="rounded-lg border border-line px-3 py-2">
                        <div className="text-[11px] text-muted">{t(setting.labelKey)}</div>
                        <div className="text-sm font-medium">
                          {option ? t(option.labelKey) : String(resolved[setting.id])}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-2 text-[11px] text-muted">{t('game.settingsNote')}</p>
              </div>
            ) : null}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-xs text-muted">{t('game.pb')}</div>
                <div className="mt-0.5 text-lg font-semibold tabular">
                  {pb ? formatScore(pb.score, pb.unit) : '—'}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted">{t('game.rank')}</div>
                <div className="mt-0.5 flex items-center gap-1.5 text-lg font-semibold">
                  <Trophy size={15} aria-hidden="true" style={{ color: game.accent }} />
                  {t(rankKey(rank))}
                </div>
              </div>
            </div>
            {pb ? <p className="mt-2 break-words text-[11px] text-muted">{t('result.conditions')}: {recordConditionLabel(game, pb, t)}</p> : null}
            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              {t('game.provisionalRank')}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {playable ? (
                <ButtonLink to={`/games/${game.slug}/play`} variant="primary" className="flex-1">
                  {t('common.playNow')}
                  <ArrowRight size={15} aria-hidden="true" />
                </ButtonLink>
              ) : null}
              <ButtonLink to={`/leaderboards?game=${game.slug}`} variant="secondary" className="flex-1">
                <Trophy size={15} aria-hidden="true" />
                {t('game.leaderboard')}
              </ButtonLink>
            </div>
            <p className="mt-3 text-xs text-muted">
              {runs > 0 ? t('game.playCount', { count: runs }) : t('game.noRecords')}
            </p>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold">{t('help.accuracyTitle')}</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">{t('game.accuracyNote')}</p>
            <p className="mt-2 flex items-start gap-1.5 text-xs text-muted">
              <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              {t('game.focusNote')}
            </p>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold">{t('game.tags')}</h2>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {game.tags.map((tag) => (
                <Badge key={tag}>{tag}</Badge>
              ))}
            </div>
            <dl className="mt-3 space-y-1.5 text-xs text-muted">
              <div className="flex justify-between gap-3">
                <dt>{t('game.rulesVersion')}</dt>
                <dd className="tabular text-ink">{game.rulesVersion}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>{t('game.gameVersion')}</dt>
                <dd className="tabular text-ink">{game.gameVersion}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>{t('common.category')}</dt>
                <dd className="text-ink">{t(categoryNameKey(game.category))}</dd>
              </div>
            </dl>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold">{t('home.methodology')}</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">{t('home.methodologyBody')}</p>
            <Link to="/help" className="mt-2 inline-block text-xs font-medium text-accent hover:underline">
              {t('common.learnMore')}
            </Link>
            <span
              className="mt-3 block h-1 w-16 rounded-full"
              style={{ backgroundColor: CATEGORY_META[game.category].accent }}
              aria-hidden="true"
            />
          </Card>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">{t('game.related')}</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {related.map((item) => (
              <GameCard key={item.id} game={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
