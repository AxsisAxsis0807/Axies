import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, HardDrive, ShieldCheck, Trash2, Upload, UserRound } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { useAppData } from '@/core/storage/AppDataContext';
import { AVATARS } from '@/core/storage/schema';
import { rankKey, recordConditionLabel } from '@/core/i18n/labels';
import { GAME_CATALOG } from '@/games/registry';
import { currentBucketBests, scoreRank } from '@/core/scoring/records';
import { formatScore } from '@/core/scoring/stats';
import { usePageMeta } from '@/hooks/usePageMeta';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge, Card, EmptyState, Stat } from '@/components/ui/primitives';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

export default function ProfilePage() {
  const { t, formatDate, formatNumber } = useI18n();
  const {
    profile,
    saveProfile,
    records,
    favorites,
    storageOk,
    backupAvailable,
    exportData,
    importData,
    restoreBackup,
    clearAll,
    recoveryAvailable,
    exportRecovery,
    blockedJournal,
    journalRecoveryAvailable,
    exportJournalRecovery,
    recoverJournal,
  } = useAppData();
  const { push } = useToast();
  const [name, setName] = useState(profile.displayName);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [journalToRecover, setJournalToRecover] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // A successfully restored/imported profile replaces the form snapshot too.
  // Failed writes leave profile unchanged and retain the user's unsaved draft.
  useEffect(() => {
    setName(profile.displayName);
    setAvatar(profile.avatar);
  }, [profile]);

  usePageMeta({
    title: t('seo.profileTitle'),
    description: t('seo.profileDescription'),
    path: '/profile',
  });

  const ranked = useMemo(() => GAME_CATALOG.flatMap((game) => currentBucketBests(game, records).map((record) => ({ game, record }))), [records]);
  const rankedGames = new Set(ranked.map(({ game }) => game.id)).size;

  const history = useMemo(() => [...records].sort((a, b) => b.playedAt - a.playedAt).slice(0, 20), [records]);

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      push(t('profile.importError'));
      if (fileInput.current) fileInput.current.value = '';
      return;
    }
    setImporting(true);
    try {
      const text = await file.text();
      if (await importData(text)) {
        push(t('profile.importSuccess'));
      } else {
        push(t('profile.importError'));
      }
    } catch {
      push(t('profile.importError'));
    } finally {
      setImporting(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title={t('profile.title')}
        subtitle={t('profile.subtitle')}
        actions={<Badge tone="accent">{t('profile.guestBadge')}</Badge>}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <span
              className="flex h-14 w-14 items-center justify-center rounded-card text-2xl"
              style={{ backgroundColor: 'var(--c-surface)', color: 'var(--c-accent)' }}
              aria-hidden="true"
            >
              {avatar}
            </span>
            <div>
              <div className="text-lg font-semibold">{profile.displayName || t('profile.guestName')}</div>
              <div className="text-xs text-muted">{t('profile.guestNote')}</div>
            </div>
          </div>

          <label htmlFor="profile-name" className="mt-4 block text-xs font-medium text-muted">
            {t('profile.displayName')}
          </label>
          <input
            id="profile-name"
            value={name}
            maxLength={32}
            onChange={(event) => setName(event.target.value)}
            placeholder={t('profile.guestName')}
            className="mt-1 h-11 w-full rounded-control border border-line bg-bg px-3 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          />
          <p className="mt-1 text-[11px] text-muted">{t('profile.displayNameHint')}</p>

          <fieldset className="mt-4">
            <legend className="text-xs font-medium text-muted">{t('profile.avatar')}</legend>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {AVATARS.map((glyph) => (
                <button
                  key={glyph}
                  type="button"
                  aria-pressed={avatar === glyph}
                  aria-label={`${t('profile.avatar')} ${glyph}`}
                  onClick={() => setAvatar(glyph)}
                  className="flex h-10 w-10 items-center justify-center rounded-control border text-lg"
                  style={{
                    borderColor: avatar === glyph ? 'var(--c-accent)' : 'var(--c-line)',
                    backgroundColor:
                      avatar === glyph ? 'color-mix(in srgb, var(--c-accent) 14%, var(--c-card))' : 'var(--c-card)',
                    color: 'var(--c-ink)',
                  }}
                >
                  {glyph}
                </button>
              ))}
            </div>
            <p className="mt-1 text-[11px] text-muted">{t('profile.avatarHint')}</p>
          </fieldset>

          <Button
            variant="primary"
            className="mt-4 w-full"
            onClick={async () => {
              if (await saveProfile({ displayName: name, avatar })) push(t('common.saved'));
              else push(t('toast.storageError'));
            }}
          >
            {t('profile.saveName')}
          </Button>

          <div className="mt-5 space-y-2 border-t border-line pt-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-muted">
                <HardDrive size={13} aria-hidden="true" />
                {t('profile.storageTitle')}
              </span>
              <span style={{ color: storageOk ? 'var(--c-success)' : 'var(--c-danger)' }}>
                {storageOk ? t('profile.storageAvailable') : t('profile.storageUnavailable')}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-muted">
                <ShieldCheck size={13} aria-hidden="true" />
                {t('common.localOnly')}
              </span>
              <span className="tabular">
                {t('profile.recordsCount', { count: formatNumber(records.length) })}
              </span>
            </div>
          </div>

          <div className="mt-4 rounded-control border border-dashed border-line p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <UserRound size={14} aria-hidden="true" />
              {t('profile.publicProfile')}
              <Badge tone="warning">{t('common.comingSoon')}</Badge>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">{t('profile.publicProfileSoon')}</p>
          </div>
        </Card>

        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <Stat label={t('statistics.plays')} value={records.length} />
            <Stat label={t('statistics.bestRanks')} value={rankedGames} />
            <Stat label={t('statistics.favorites')} value={favorites.length} />
          </div>

          <Card className="p-4">
            <h2 className="text-sm font-semibold">{t('profile.ranksTitle')}</h2>
            {ranked.length > 0 ? (
              <ul className="mt-2 divide-y divide-line">
                {ranked.map((entry) => {
                  const game = entry.game;
                  const record = entry.record;
                  if (!record) return null;
                  return (
                    <li key={record.id}>
                      <Link
                        to={`/games/${game.slug}`}
                        className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm hover:text-accent"
                      >
                        <span className="min-w-0 flex-1 break-words">{t(game.nameKey)}<span className="block text-[11px] text-muted">{recordConditionLabel(game, record, t)}</span></span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="font-medium tabular">{formatScore(record.score, record.unit)}</span>
                          <Badge tone="accent">{t(rankKey(scoreRank(game, record)))}</Badge>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="mt-2">
                <EmptyState
                  title={t('profile.ranksEmpty')}
                  action={<ButtonLink to="/explore" size="sm">{t('explore.title')}</ButtonLink>}
                />
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            <h2 className="border-b border-line p-4 text-sm font-semibold">{t('profile.historyTitle')}</h2>
            {history.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[460px] text-sm">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-wider text-muted">
                      <th className="px-4 py-2 font-medium">{t('leaderboard.game')}</th>
                      <th className="px-2 py-2 text-right font-medium">{t('leaderboard.score')}</th>
                      <th className="px-4 py-2 text-right font-medium">{t('leaderboard.playedAt')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((record) => {
                      const game = GAME_CATALOG.find((item) => item.id === record.gameId);
                      return (
                        <tr key={record.id} className="border-t border-line">
                          <td className="px-4 py-2.5">{game ? t(game.nameKey) : record.gameId}</td>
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
            ) : (
              <div className="p-4">
                <EmptyState title={t('profile.historyEmpty')} />
              </div>
            )}
          </Card>

          <Card className="p-4">
            <h2 className="text-sm font-semibold">{t('profile.dataTitle')}</h2>
            <p className="mt-1 text-[11px] text-muted">
              {t('profile.guestNote')} {t('profile.importHint')}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                onClick={() => {
                  if (exportData()) push(t('profile.exportSuccess')); else push(t('toast.storageError'));
                }}
              >
                <Download size={15} aria-hidden="true" />
                {t('profile.exportData')}
              </Button>
              <Button onClick={() => fileInput.current?.click()} disabled={importing}>
                <Upload size={15} aria-hidden="true" />
                {t('profile.importData')}
              </Button>
              <input
                ref={fileInput}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                aria-label={t('profile.importData')}
                onChange={(event) => void handleImport(event.target.files?.[0])}
              />
              {recoveryAvailable ? (
                <Button onClick={() => { if (exportRecovery()) push(t('profile.exportSuccess')); else push(t('toast.storageError')); }}>
                  <Download size={15} aria-hidden="true" />
                  {t('profile.exportData')} · axies-recovery-original.json
                </Button>
              ) : null}
              {journalRecoveryAvailable ? (
                <Button onClick={() => { if (exportJournalRecovery()) push(t('profile.exportSuccess')); else push(t('toast.storageError')); }}>
                  <Download size={15} aria-hidden="true" />
                  {t('profile.exportData')} · axies-journal-original.json
                </Button>
              ) : null}
              {blockedJournal !== null ? (
                <Button onClick={() => setJournalToRecover(blockedJournal)}>{t('profile.journalRecover')}</Button>
              ) : null}
              {backupAvailable ? (
                <Button
                  onClick={async () => {
                    if (await restoreBackup()) push(t('toast.imported')); else push(t('profile.importError'));
                  }}
                >
                  {t('common.restoreBackup')}
                </Button>
              ) : null}
              <Button variant="danger" onClick={() => setDeleteOpen(true)}>
                <Trash2 size={15} aria-hidden="true" />
                {t('profile.deleteData')}
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={journalToRecover !== null}
        onClose={() => setJournalToRecover(null)}
        title={t('profile.journalRecover')}
        description={t('profile.journalRecoveryBody')}
        footer={<>
          <Button onClick={() => setJournalToRecover(null)}>{t('common.cancel')}</Button>
          <Button onClick={async () => {
            if (journalToRecover !== null && await recoverJournal(journalToRecover)) {
              setJournalToRecover(null);
              push(t('common.saved'));
            } else push(t('toast.storageError'));
          }}>{t('profile.journalRecover')}</Button>
        </>}
      />
      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={t('profile.deleteTitle')}
        description={t('profile.deleteBody')}
        footer={
          <>
            <Button onClick={() => setDeleteOpen(false)}>{t('common.cancel')}</Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (!await clearAll()) { push(t('toast.storageError')); return; }
                setName('');
                setAvatar(AVATARS[0]);
                setDeleteOpen(false);
                push(t('toast.deleted'));
              }}
            >
              {t('profile.deleteAction')}
            </Button>
          </>
        }
      />
    </div>
  );
}
