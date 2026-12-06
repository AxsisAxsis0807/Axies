import { Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Play, ShieldAlert, Timer, TriangleAlert } from 'lucide-react';
import type { GameDefinition } from '@/games/registry';
import { getGameComponent, resolveSettings, settingNumber } from '@/games/registry';
import { useAppData } from '@/core/storage/AppDataContext';
import { useI18n } from '@/core/i18n';
import { inputKey } from '@/core/i18n/labels';
import type {
  GameOutcome,
  GameSettings,
  HudState,
  RankTier,
  RecordedInputMethod,
  ScoreBucket,
  ScoreRecord,
} from '@/core/types';
import { bucketKey, isBetter } from '@/core/types';
import { detectDeviceClass } from '@/core/input/device';
import { useGameSession } from '@/core/gameplay/useGameSession';
import { rankForScore } from '@/core/scoring/rank';
import { bestInBucket, matchesScoreDefinition } from '@/core/scoring/records';
import { createId } from '@/core/storage/schema';
import { playCue } from '@/core/audio/cues';
import { Button } from '@/components/ui/Button';
import { Card, ProgressBar, Select, Skeleton } from '@/components/ui/primitives';
import { Modal } from '@/components/ui/Modal';
import { ResultPanel } from '@/games/shared/ResultPanel';
import type { RunResult } from '@/games/shared/types';

function recordDuration(game: GameDefinition, settings: GameSettings): number {
  if (game.id === 'tapspeed') return settingNumber(settings, 'duration', game.durationSec);
  return game.durationSec;
}

export function GameRunner({ game, onExit }: { game: GameDefinition; onExit: () => void }) {
  const { t } = useI18n();
  const { settings: appSettings, setGameSettings, addRecord, records, storageOk } = useAppData();
  const [settings, setSettings] = useState<GameSettings>(() =>
    resolveSettings(game, appSettings.gameSettings[game.id]),
  );
  const session = useGameSession();
  const { finish: finishSession, fail: failSession, sessionStartedAt } = session;
  const [hud, setHud] = useState<HudState>({});
  const [result, setResult] = useState<RunResult | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const finished = useRef(false);
  const deviceClass = useMemo(() => detectDeviceClass(), []);
  const GameComponent = getGameComponent(game.id);

  const sound = useMemo(
    () => ({
      hit: () => playCue('hit', { enabled: appSettings.sound, volume: appSettings.volume }),
      miss: () => playCue('miss', { enabled: appSettings.sound, volume: appSettings.volume }),
      cue: (name: 'ready' | 'go' | 'hit' | 'miss' | 'best') =>
        playCue(name, { enabled: appSettings.sound, volume: appSettings.volume }),
    }),
    [appSettings.sound, appSettings.volume],
  );

  const handleFinish = useCallback(
    (outcome: GameOutcome) => {
      if (finished.current) return;
      if (!matchesScoreDefinition(game, { gameId: game.id, ...outcome })) { finished.current = true; failSession(); return; }
      if (!finishSession()) return;
      finished.current = true;

      const inputMethod: RecordedInputMethod = outcome.inputMethod ?? 'unknown';
      const bucket: ScoreBucket = {
        settings,
        gameId: game.id,
        inputMethod,
        difficulty: game.difficulty,
        durationSec: recordDuration(game, settings),
        rulesVersion: game.rulesVersion,
      };
      const previousBest = bestInBucket(records, bucket, outcome.lowerIsBetter, outcome.unit) ?? null;
      const newBest = !previousBest || isBetter(outcome.score, previousBest.score, outcome.lowerIsBetter);
      const sessionMs = sessionStartedAt !== null
        ? Math.max(0, performance.now() - sessionStartedAt)
        : 0;

      const record: ScoreRecord = {
        id: createId(),
        gameId: game.id,
        slug: game.slug,
        score: outcome.score,
        unit: outcome.unit,
        lowerIsBetter: outcome.lowerIsBetter,
        inputMethod,
        deviceClass,
        difficulty: game.difficulty,
        durationSec: bucket.durationSec,
        rulesVersion: game.rulesVersion,
        gameVersion: game.gameVersion,
        validTrials: outcome.validTrials,
        invalidTrials: outcome.invalidTrials,
        metrics: outcome.metrics,
        settings,
        playedAt: Date.now(),
        sessionMs,
      };

      const rank: RankTier = rankForScore(
        { direction: game.score.direction, thresholds: game.rankThresholds },
        outcome.score,
      );

      addRecord(record);
      setResult({ outcome, record, previousBest, newBest, rank });
      if (newBest) sound.cue('best');
    },
    [addRecord, deviceClass, game, records, finishSession, failSession, sessionStartedAt, settings, sound],
  );

  const requestExit = () => {
    if (session.phase === 'playing' || session.phase === 'countdown') {
      setConfirmExit(true);
      return;
    }
    onExit();
  };

  const retry = () => {
    finished.current = false;
    setResult(null);
    setHud({});
    session.reset();
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const updateSetting = (id: string, value: string) => {
    const next = { ...settings, [id]: value };
    setSettings(next);
    setGameSettings(game.id, next);
  };

  const inputLabel = t(inputKey(result?.record.inputMethod ?? 'unknown'));
  const remainingHud =
    hud.trialIndex !== undefined && hud.trialTotal !== undefined
      ? `${t('play.trial')} ${hud.trialIndex}/${hud.trialTotal}`
      : '';

  return (
    <div className="min-h-dvh bg-bg">
      <header className="safe-top sticky top-0 z-20 border-b border-line bg-bg px-3 py-2 md:px-6">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={requestExit}
            className="inline-flex h-10 items-center gap-1.5 rounded-control px-2 text-sm text-muted hover:bg-surface hover:text-ink"
          >
            <ArrowLeft size={16} aria-hidden="true" className="shrink-0 rtl:rotate-180" />
            {t('common.back')}
          </button>
          <div className="flex items-center gap-2 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1">
              <ShieldAlert size={13} aria-hidden="true" />
              {t('play.adFree')}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="hidden sm:inline">{t('play.focusMode')}</span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-3 pb-10 pt-4 md:px-6">
        {session.phase !== 'result' ? (
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
              {t('game.detailEyebrow')}
            </p>
            <h1 className="mt-0.5 text-xl font-semibold tracking-tight sm:text-2xl">
              {t(game.nameKey)}
            </h1>
          </div>
          <span className="text-xs text-muted">
            {inputLabel !== t('input.unknown') ? inputLabel : game.inputs.map((i) => t(inputKey(i))).join(' / ')}
          </span>
        </div>
        ) : null}

        {session.phase === 'result' && result ? (
          <ResultPanel game={game} run={result} onRetry={retry} />
        ) : null}

        {session.phase === 'ready' ? (
          <Card className="p-5">
            <h2 className="text-lg font-semibold">{t(game.taglineKey)}</h2>
            <div className="mt-3 rounded-control bg-surface p-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                {t('common.rules')}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink">{t(game.rulesKey)}</p>
            </div>

            {game.settings.length > 0 ? (
              <details className="mt-4">
                <summary className="cursor-pointer rounded-control py-2 text-sm font-semibold text-muted">
                  {t('common.gameSettings')}
                </summary>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  {game.settings.map((setting) => (
                    <Select
                      key={setting.id}
                      id={`setting-${setting.id}`}
                      label={t(setting.labelKey)}
                      value={String(settings[setting.id] ?? setting.defaultValue)}
                      onChange={(event) => updateSetting(setting.id, event.target.value)}
                    >
                      {setting.options.map((option) => (
                        <option key={option.value} value={option.value}>
                          {t(option.labelKey)}
                        </option>
                      ))}
                    </Select>
                  ))}
                </div>
              </details>
            ) : null}

            <div className="mt-5 flex flex-col gap-2">
              <Button variant="primary" size="lg" className="w-full" onClick={session.start}>
                <Play size={17} aria-hidden="true" />
                {t('play.start')}
              </Button>
              <span className="text-xs text-muted">{t('play.countdownHint')}</span>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              {t('game.focusNote')} {t('play.pauseNotSupported')}
            </p>
          </Card>
        ) : null}

        {session.phase === 'countdown' ? (
          <Card className="relative flex min-h-[320px] items-center justify-center overflow-hidden p-6">
            <div className="text-center">
              <p className="text-sm text-muted">{t('play.countdown')}</p>
              <div
                key={session.countdown}
                className="animate-pop-in mt-2 text-7xl font-extrabold tabular"
                style={{ color: 'var(--c-accent)' }}
                role="status"
                aria-live="assertive"
              >
                {session.countdown > 0 ? session.countdown : t('play.go')}
              </div>
            </div>
          </Card>
        ) : null}

        {session.phase === 'playing' ? (
          <div>
            <div className="mb-2 flex items-end justify-between gap-3">
              <div>
                <span className="text-xs uppercase tracking-wider text-muted">
                  {hud.scoreLabel ?? t('play.score')}
                </span>
                <span className="ml-2 text-2xl font-bold tabular">
                  {hud.scoreValue ?? '—'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted">
                <Timer size={13} aria-hidden="true" />
                {hud.detail ?? remainingHud}
              </div>
            </div>
            <ProgressBar value={hud.progress ?? 0} label={t('play.progress')} />
            <Card className="relative mt-3 overflow-hidden p-3 sm:p-5">
              {/* Keep physical game coordinates and lane order independent of UI direction. */}
              <div dir="ltr" data-testid="physical-game-surface">
              {GameComponent ? (
                <Suspense fallback={<Skeleton className="h-64 w-full" />}>
                  <GameComponent
                    settings={settings}
                    finish={handleFinish}
                    setHud={setHud}
                    sound={sound}
                    t={t}
                  />
                </Suspense>
              ) : (
                <p className="p-6 text-sm text-muted">{t('play.unsupportedBody')}</p>
              )}
              </div>
            </Card>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
              <span aria-live="polite">
                {hud.statusKey ? t(hud.statusKey) : t('leaderboard.localNote')}
              </span>
              <Button variant="ghost" size="sm" onClick={requestExit}>
                {t('play.abort')}
              </Button>
            </div>
          </div>
        ) : null}

        {session.phase === 'invalid' ? (
          <Card className="p-6 text-center">
            <TriangleAlert size={26} className="mx-auto" style={{ color: 'var(--c-warning)' }} aria-hidden="true" />
            <h2 className="mt-2 text-lg font-semibold">{t('play.invalidTitle')}</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted">
              {session.invalidReason === 'background'
                ? t('play.invalidBackground')
                : t('play.invalidFocus')}
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <Button variant="primary" onClick={retry}>
                {t('common.retry')}
              </Button>
              <Button onClick={onExit}>{t('common.backToGames')}</Button>
            </div>
          </Card>
        ) : null}

        {session.phase === 'cancelled' ? (
          <Card className="p-6 text-center">
            <h2 className="text-lg font-semibold">{t('play.cancelledTitle')}</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted">{t('play.cancelledBody')}</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button variant="primary" onClick={retry}>
                {t('common.retry')}
              </Button>
              <Button onClick={onExit}>{t('common.backToGames')}</Button>
            </div>
          </Card>
        ) : null}

        {session.phase === 'error' ? (
          <Card className="p-6 text-center">
            <h2 className="text-lg font-semibold">{t('play.errorTitle')}</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted">{t('play.errorBody')}</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button variant="primary" onClick={retry}>
                {t('common.retry')}
              </Button>
            </div>
          </Card>
        ) : null}

        {!storageOk && session.phase === 'result' ? (
          <p className="mt-3 text-center text-xs" style={{ color: 'var(--c-warning)' }}>
            {t('result.saveFailed')}
          </p>
        ) : null}
      </main>

      <Modal
        open={confirmExit}
        onClose={() => setConfirmExit(false)}
        title={t('play.abortTitle')}
        description={t('play.abortBody')}
        footer={
          <>
            <Button onClick={() => setConfirmExit(false)}>{t('play.keepPlaying')}</Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmExit(false);
                session.abort();
                onExit();
              }}
            >
              {t('play.quit')}
            </Button>
          </>
        }
      />
    </div>
  );
}

/** Kept for callers that need a bucket key without re-importing domain helpers. */
export { bucketKey };
