import { useRef, useState } from 'react';
import {
  Accessibility,
  Database,
  Download,
  Gamepad2,
  Languages,
  Monitor,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useI18n, LOCALES } from '@/core/i18n';
import { useAppData } from '@/core/storage/AppDataContext';
import { DEFAULT_KEYBINDS, type LanguagePreference, type ThemePreference } from '@/core/storage/schema';
import { keyLabel } from '@/core/input/device';
import { previewCue } from '@/core/audio/cues';
import { GAME_CATALOG, resolveSettings } from '@/games/registry';
import type { InputMethod } from '@/core/types';
import { useGamepadStatus } from '@/hooks/useGamepadStatus';
import { usePageMeta } from '@/hooks/usePageMeta';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge, Card, Select } from '@/components/ui/primitives';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div>
      <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>
      <div className="flex flex-wrap gap-1 rounded-control border border-line bg-bg p-1">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className="min-h-9 min-w-0 flex-1 whitespace-normal break-words rounded-md px-3 py-1.5 text-xs font-medium transition-colors"
            style={{
              backgroundColor: value === option.value ? 'var(--c-card)' : 'transparent',
              color: value === option.value ? 'var(--c-text)' : 'var(--c-muted)',
              boxShadow: value === option.value ? '0 1px 3px rgba(0,0,0,0.12)' : undefined,
            }}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Switch({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-4 py-2">
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <div className="text-sm font-medium">{label}</div>
        {hint ? <div className="mt-0.5 text-[11px] text-muted">{hint}</div> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className="relative h-7 w-12 shrink-0 rounded-full border transition-colors"
        style={{
          backgroundColor: checked ? 'var(--c-accent)' : 'var(--c-surface)',
          borderColor: checked ? 'var(--c-accent)' : 'var(--c-line)',
        }}
      >
        <span
          className="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-[inset-inline-start]"
          style={{ insetInlineStart: checked ? 'calc(100% - 22px)' : '2px' }}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}

type ThemeOption = ThemePreference;

export default function SettingsPage() {
  const { t, locale, formatNumber } = useI18n();
  const {
    settings,
    records,
    updateSettings,
    setLanguage,
    resetSettings,
    setGameSettings,
    exportData,
    importData,
    restoreBackup,
    clearAll,
    backupAvailable,
    storageOk,
  } = useAppData();
  const { push } = useToast();
  const gamepad = useGamepadStatus();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [languageSaving, setLanguageSaving] = useState(false);
  const languagePending = useRef(false);
  const [keyError, setKeyError] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  usePageMeta({
    title: t('seo.settingsTitle'),
    description: t('seo.settingsDescription'),
    path: '/settings',
  });

  const changeKeybind = (lane: number, raw: string) => {
    const letter = raw.trim().slice(-1).toUpperCase();
    if (!/^[A-Z]$/.test(letter)) return;
    const code = `Key${letter}`;
    const next = [...settings.keybinds] as [string, string, string, string];
    next[lane] = code;
    if (new Set(next).size !== 4) {
      setKeyError(true);
      return;
    }
    setKeyError(false);
    updateSettings({ keybinds: next });
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      push(t('profile.importError'));
      if (fileInput.current) fileInput.current.value = '';
      return;
    }
    try {
      const text = await file.text();
      push(await importData(text) ? t('profile.importSuccess') : t('profile.importError'));
    } catch {
      push(t('profile.importError'));
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

      {!storageOk ? (
        <div
          className="mb-4 rounded-control border px-3 py-2 text-xs"
          style={{ borderColor: 'var(--c-warning)', color: 'var(--c-warning)' }}
        >
          {t('profile.storageUnavailable')}
        </div>
      ) : null}

      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Palette size={16} aria-hidden="true" />
            {t('settings.appearance')}
          </h2>
          <div className="space-y-3">
            <Segmented<ThemeOption>
              label={t('settings.theme')}
              value={settings.theme}
              onChange={(value) => updateSettings({ theme: value })}
              options={[
                { value: 'system', label: t('settings.themeSystem') },
                { value: 'light', label: t('settings.themeLight') },
                { value: 'dark', label: t('settings.themeDark') },
              ]}
            />
            <Segmented<'full' | 'reduced'>
              label={t('settings.motion')}
              value={settings.motion}
              onChange={(value) => updateSettings({ motion: value })}
              options={[
                { value: 'full', label: t('settings.motionFull') },
                { value: 'reduced', label: t('settings.motionReduced') },
              ]}
            />
            <p className="text-[11px] text-muted">{t('settings.motionHint')}</p>
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Languages size={16} aria-hidden="true" />
            {t('settings.language')}
          </h2>
          <Select
            id="settings-language"
            label={t('settings.language')}
            value={settings.language}
            disabled={languageSaving}
            aria-busy={languageSaving}
            onChange={async (event) => {
              if (languagePending.current) return;
              const language = event.target.value as LanguagePreference;
              languagePending.current = true;
              setLanguageSaving(true);
              try {
                if (!await setLanguage(language)) push(t('toast.storageError'));
              } finally {
                languagePending.current = false;
                setLanguageSaving(false);
              }
            }}
          >
            <option value="system">{t('settings.languageSystem')}</option>
            {LOCALES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </Select>
          <p className="mt-2 text-[11px] text-muted">
            {t('settings.languageHint')} ({locale})
          </p>

          <h2 className="mb-1 mt-5 flex items-center gap-2 text-sm font-semibold">
            <Volume2 size={16} aria-hidden="true" />
            {t('settings.sound')}
          </h2>
          <Switch
            label={settings.sound ? t('common.on') : t('common.off')}
            checked={settings.sound}
            onChange={(value) => updateSettings({ sound: value })}
            hint={t('settings.soundHint')}
          />
          <label htmlFor="settings-volume" className="mt-1 block text-xs text-muted">
            {t('settings.volume')} — {Math.round(settings.volume * 100)}%
          </label>
          <div className="flex min-w-0 flex-col items-stretch gap-2 sm:flex-row sm:items-center">
            <input
              id="settings-volume"
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.volume * 100)}
              disabled={!settings.sound}
              onChange={(event) => updateSettings({ volume: Number(event.target.value) / 100 })}
              className="h-11 min-w-0 w-full flex-1 accent-[color:var(--c-accent)] disabled:opacity-40"
            />
            <Button
              size="sm"
              onClick={() => previewCue(settings.sound ? settings.volume : 0)}
              disabled={!settings.sound}
            >
              {t('settings.soundTest')}
            </Button>
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <SlidersHorizontal size={16} aria-hidden="true" />
            {t('settings.input')}
          </h2>
          <Select
            id="settings-input"
            label={t('settings.preferredInput')}
            value={settings.preferredInput}
            onChange={(event) =>
              updateSettings({ preferredInput: event.target.value as 'auto' | InputMethod })
            }
          >
            <option value="auto">{t('common.all')}</option>
            <option value="touch">{t('input.touch')}</option>
            <option value="mouse">{t('input.mouse')}</option>
            <option value="keyboard">{t('input.keyboard')}</option>
            <option value="gamepad">{t('input.gamepad')}</option>
          </Select>
          <p className="mt-1 text-[11px] text-muted">{t('settings.preferredInputHint')}</p>

          <h3 className="mb-1 mt-4 text-xs font-semibold uppercase tracking-wider text-muted">
            {t('settings.keybinds')}
          </h3>
          <p className="mb-2 text-[11px] text-muted">{t('settings.keybindsHint')}</p>
          <div dir="ltr" className="grid grid-cols-4 gap-2">
            {settings.keybinds.map((code, lane) => (
              <div key={lane} className="min-w-0">
                <label
                  htmlFor={`keybind-${lane}`}
                  dir="auto"
                  className="mb-1 block text-[11px] text-muted [overflow-wrap:anywhere]"
                >
                  {t('settings.keybindLane', { lane: lane + 1 })}
                </label>
                <input
                  id={`keybind-${lane}`}
                  value={keyLabel(code)}
                  maxLength={1}
                  inputMode="text"
                  onChange={(event) => changeKeybind(lane, event.target.value)}
                  aria-invalid={keyError}
                  className="h-11 min-w-0 w-full rounded-control border border-line bg-bg text-center text-sm font-semibold uppercase text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                />
              </div>
            ))}
          </div>
          {keyError ? (
            <p className="mt-1 text-[11px]" style={{ color: 'var(--c-danger)' }}>
              {t('settings.keybindConflict')}
            </p>
          ) : null}
          <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2">
            <Button
              size="sm"
              onClick={() => {
                updateSettings({ keybinds: [...DEFAULT_KEYBINDS] });
                setKeyError(false);
              }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              {t('settings.keybindReset')}
            </Button>
            <span dir="ltr" className="min-w-0 text-[11px] text-muted [overflow-wrap:anywhere]">
              {settings.keybinds.map((code) => keyLabel(code)).join(' · ')}
            </span>
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Gamepad2 size={16} aria-hidden="true" />
            {t('settings.gamepad')}
          </h2>
          <div
            className="flex items-center justify-between gap-2 rounded-control border border-line bg-bg px-3 py-2.5 text-sm"
            aria-live="polite"
          >
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {!gamepad.supported
                ? t('settings.gamepadUnsupported')
                : gamepad.connected
                  ? t('settings.gamepadConnected', { name: gamepad.name ?? '' })
                  : t('settings.gamepadNone')}
            </span>
            <Badge tone={gamepad.connected ? 'success' : 'neutral'}>
              {gamepad.connected ? t('common.on') : t('common.off')}
            </Badge>
          </div>
          <p className="mt-2 text-[11px] text-muted">{t('settings.gamepadHint')}</p>

          <h2 className="mb-1 mt-5 flex items-center gap-2 text-sm font-semibold">
            <Accessibility size={16} aria-hidden="true" />
            {t('settings.accessibility')}
          </h2>
          <Switch
            label={t('settings.focusRings')}
            checked={settings.focusRings}
            onChange={(value) => updateSettings({ focusRings: value })}
            hint={t('settings.focusRingsHint')}
          />
        </Card>

        <Card className="p-4 lg:col-span-2">
          <h2 className="mb-1 text-sm font-semibold">{t('settings.perGame')}</h2>
          <p className="mb-3 text-[11px] text-muted">{t('settings.perGameHint')}</p>
          <div className="grid min-w-0 grid-cols-1 gap-2 md:grid-cols-2">
            {GAME_CATALOG.map((game) => {
              const current = resolveSettings(game, settings.gameSettings[game.id]);
              if (game.settings.length === 0) return null;
              return (
                <details key={game.id} className="min-w-0 rounded-control border border-line bg-bg">
                  <summary className="flex min-w-0 cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm">
                    <span className="flex min-w-0 items-center gap-2 [overflow-wrap:anywhere]">
                      <span className="shrink-0" style={{ color: game.accent }} aria-hidden="true">
                        {game.preview.glyph}
                      </span>
                      {t(game.nameKey)}
                    </span>
                    <span className="min-w-0 text-[11px] text-muted [overflow-wrap:anywhere]">{t('common.gameSettings')}</span>
                  </summary>
                  <div className="grid gap-2 border-t border-line p-3 sm:grid-cols-2">
                    {game.settings.map((setting) => (
                      <Select
                        key={setting.id}
                        id={`game-setting-${game.id}-${setting.id}`}
                        label={t(setting.labelKey)}
                        value={String(current[setting.id] ?? setting.defaultValue)}
                        onChange={(event) =>
                          setGameSettings(game.id, { ...current, [setting.id]: event.target.value })
                        }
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
              );
            })}
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold">
            <Database size={16} aria-hidden="true" />
            {t('profile.dataTitle')}
          </h2>
          <p className="text-[11px] text-muted">
            {t('common.localOnly')} ·{' '}
            {t('profile.recordsCount', { count: formatNumber(records.length) })}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              onClick={() => {
                if (exportData()) push(t('profile.exportSuccess')); else push(t('toast.storageError'));
              }}
            >
              <Download size={14} aria-hidden="true" />
              {t('common.export')}
            </Button>
            <Button onClick={() => fileInput.current?.click()}>
              <Upload size={14} aria-hidden="true" />
              {t('common.import')}
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label={t('common.import')}
              onChange={(event) => void handleImport(event.target.files?.[0])}
            />
            {backupAvailable ? (
              <Button onClick={async () => { if (await restoreBackup()) push(t('toast.imported')); else push(t('profile.importError')); }}>
                {t('common.restoreBackup')}
              </Button>
            ) : null}
            <Button variant="danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 size={14} aria-hidden="true" />
              {t('profile.deleteData')}
            </Button>
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="mb-1 text-sm font-semibold">{t('settings.privacyTitle')}</h2>
          <p className="text-[11px] leading-relaxed text-muted">{t('settings.privacyBody')}</p>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">{t('settings.privacyNoAccount')}</p>
          <Button
            className="mt-3"
            onClick={async () => {
              const saved = await resetSettings();
              push(t(saved ? 'settings.resetDone' : 'toast.storageError'));
            }}
          >
            <RotateCcw size={14} aria-hidden="true" />
            {t('settings.resetSettings')}
          </Button>
        </Card>
      </div>

      <p className="mt-4 flex items-center gap-1.5 text-[11px] text-muted">
        <Monitor size={12} aria-hidden="true" />
        {t('app.name')} v0.3.0 · {t('settings.subtitle')}
      </p>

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
