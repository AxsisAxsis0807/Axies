import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Download, RefreshCw, Share2, Trophy } from 'lucide-react';
import type { GameDefinition } from '@/games/registry';
import type { RunResult } from '@/games/shared/types';
import { useI18n } from '@/core/i18n';
import { useAppData } from '@/core/storage/AppDataContext';
import { deviceKey, inputKey, rankKey, difficultyKey, recordConditionLabel } from '@/core/i18n/labels';
import { formatMetricValue, formatScore, formatScoreNumber } from '@/core/scoring/stats';
import { categoryNameKey } from '@/core/i18n/labels';
import { Badge, Card, ProgressBar } from '@/components/ui/primitives';
import { Button, ButtonLink } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { downloadBlob, generateResultCard, type CardRatio } from '@/features/sharing/shareCard';

export function ResultPanel({
  game,
  run,
  onRetry,
}: {
  game: GameDefinition;
  run: RunResult;
  onRetry: () => void;
}) {
  const { t, formatDate, formatNumber, locale } = useI18n();
  const { storageOk, storagePending, records } = useAppData();
  const { push } = useToast();
  const [busy, setBusy] = useState<CardRatio | null>(null);

  const { outcome, record, previousBest, newBest, rank } = run;
  const bestScore = newBest ? outcome.score : (previousBest?.score ?? outcome.score);
  const delta = previousBest ? outcome.score - previousBest.score : null;
  const improved = previousBest ? newBest : true;
  const rankLabel = t(rankKey(rank));

  const conditions = [
    { label: t('result.input'), value: t(inputKey(record.inputMethod)) },
    { label: t('result.device'), value: t(deviceKey(record.deviceClass)) },
    { label: t('result.duration'), value: formatNumber(Math.round(record.durationSec)) + ' s' },
    { label: t('result.rulesVersion'), value: record.rulesVersion },
    { label: t('common.difficulty'), value: t(difficultyKey(record.difficulty)) },
    ...game.settings.map(setting => ({ label: t(setting.labelKey), value: (() => {
      const value = record.settings[setting.id];
      const option = setting.options.find(item => item.value === value);
      return option ? t(option.labelKey) : String(value ?? '—');
    })() })),
  ];

  const shareText = t('result.shareText', {
    game: t(game.nameKey),
    score: formatScoreNumber(outcome.score, outcome.unit, locale),
    unit: outcome.unit,
    rank: rankLabel,
  }).replace(/\s{2,}/g, ' ') + '\n' + t('result.conditions') + ': ' + recordConditionLabel(game, record, t);

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'AXIES', text: shareText });
      } catch {
        // The user cancelled or sharing failed; nothing else to do.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(shareText);
      push(t('toast.copied'));
    } catch {
      push(t('result.shareFailed'));
    }
  };

  const handleCard = async (ratio: CardRatio) => {
    setBusy(ratio);
    try {
      const blob = await generateResultCard(
        {
          gameName: t(game.nameKey),
          scoreText: formatScoreNumber(outcome.score, outcome.unit, locale),
          unit: outcome.unit,
          rankText: `${t('common.rank')} · ${rankLabel}`,
          pbText: `${t('result.pb')}: ${formatScore(bestScore, outcome.unit, locale)}`,
          inputText: recordConditionLabel(game, record, t),
          dateText: formatDate(record.playedAt),
          direction: locale === 'ar' ? 'rtl' : 'ltr',
          tagline: t('app.tagline'),
          accent: game.accent,
        },
        ratio,
      );
      if (!blob) {
        push(t('result.shareFailed'));
        return;
      }
      downloadBlob(blob, `axies-${game.slug}-${ratio}.png`);
      push(t('result.cardDownloaded'));
    } catch {
      push(t('result.shareFailed'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="animate-fade-in mx-auto w-full max-w-3xl space-y-4">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
          {t('result.eyebrow')}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{t(game.nameKey)}</h1>
          <Badge tone={newBest ? 'success' : 'neutral'}>
            {newBest ? t('result.newBest') : t('result.noNewBest')}
          </Badge>
        </div>
        <p className="mt-1 text-sm text-muted">{t(categoryNameKey(game.category))}</p>
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-muted">{t('result.score')}</div>
            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <span className="max-w-full break-all text-4xl font-extrabold tracking-tight tabular text-ink sm:text-5xl">
                {formatScoreNumber(outcome.score, outcome.unit, locale)}
              </span>
              <span className="text-lg font-medium text-muted">{outcome.unit}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-wider text-muted">{t('result.rank')}</div>
            <div className="mt-1 flex items-center justify-end gap-1.5 text-lg font-semibold">
              <Trophy size={16} aria-hidden="true" style={{ color: 'var(--c-accent)' }} />
              {rankLabel}
            </div>
            {game.rankProvisional ? (
              <p className="mt-1 max-w-[16rem] text-[11px] leading-snug text-muted">
                {t('game.provisionalRank')}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-3">
          <div>
            <div className="text-xs text-muted">{t('result.pb')}</div>
            <div className="mt-0.5 font-semibold tabular">{formatScore(bestScore, outcome.unit, locale)}</div>
          </div>
          <div>
            <div className="text-xs text-muted">{t('result.diff')}</div>
            <div
              className="mt-0.5 font-semibold tabular"
              style={{
                color:
                  delta === null
                    ? 'var(--c-muted)'
                    : improved
                      ? 'var(--c-success)'
                      : 'var(--c-muted)',
              }}
            >
              {delta === null
                ? '—'
                : `${delta > 0 ? '+' : ''}${formatScore(delta, outcome.unit, locale)}`}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted">{t('result.validTrials')}</div>
            <div className="mt-0.5 font-semibold tabular">
              {formatNumber(outcome.validTrials)}
              {outcome.invalidTrials > 0 ? (
                <span className="ml-2 text-xs font-normal text-muted">
                  {t('result.invalidTrials')}: {formatNumber(outcome.invalidTrials)}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {outcome.metrics.length > 0 ? (
          <div className="mt-4 border-t border-line pt-4">
            <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
              {outcome.metrics.map((metric) => (
                <div key={metric.key} className="flex items-baseline justify-between gap-3 text-sm">
                  <dt className="text-muted">{t(metric.labelKey)}</dt>
                  <dd className="font-medium tabular">
                    {formatMetricValue(metric.value, metric.unit, locale)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}

        <div className="mt-4 border-t border-line pt-4">
          <div className="mb-2 text-xs uppercase tracking-wider text-muted">
            {t('result.conditions')}
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4" data-testid="result-conditions">
            {conditions.map((condition) => (
              <div key={condition.label + ':' + condition.value} className="min-w-0 break-words rounded-lg bg-surface px-2.5 py-2">
                <div className="text-muted">{condition.label}</div>
                <div className="mt-0.5 font-medium text-ink">{condition.value}</div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted">
            {storagePending ? t('common.loading') : storageOk ? t('result.saved') : t('result.saveFailed')}
          </p>
        </div>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button variant="primary" size="lg" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" />
          {t('result.retry')}
        </Button>
        <ButtonLink to={`/leaderboards?game=${game.slug}`} variant="secondary" size="lg">
          <Trophy size={16} aria-hidden="true" />
          {t('result.leaderboard')}
        </ButtonLink>
        <ButtonLink to="/explore" variant="ghost" size="lg">
          {t('result.otherGames')}
          <ArrowRight size={15} aria-hidden="true" />
        </ButtonLink>
      </div>

      <Card className="p-5">
        <h2 className="text-sm font-semibold">{t('result.shareCardTitle')}</h2>
        <p className="mt-1 text-xs text-muted">{t('result.shareCard')}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => void handleCard('square')} disabled={busy !== null}>
            <Download size={14} aria-hidden="true" /> {t('result.square')}
          </Button>
          <Button size="sm" onClick={() => void handleCard('portrait')} disabled={busy !== null}>
            <Download size={14} aria-hidden="true" /> {t('result.portrait')}
          </Button>
          <Button size="sm" onClick={() => void handleCard('landscape')} disabled={busy !== null}>
            <Download size={14} aria-hidden="true" /> {t('result.landscape')}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => void handleShare()}>
            <Share2 size={14} aria-hidden="true" /> {t('result.share')}
          </Button>
        </div>
        <p className="mt-3 text-[11px] text-muted">
          {t('leaderboard.localNote')}{' '}
          <Link to="/help" className="text-accent hover:underline">
            {t('common.learnMore')}
          </Link>
        </p>
      </Card>

      <p className="text-center text-[11px] text-muted">
        {records.filter((item) => item.gameId === game.id).length > 0
          ? t('game.playCount', {
              count: records.filter((item) => item.gameId === game.id).length,
            })
          : t('game.noRecords')}
      </p>
    </div>
  );
}

export function RankProgressBar({
  ratio,
  label,
}: {
  ratio: number;
  label: string;
}) {
  return <ProgressBar value={ratio} label={label} />;
}
