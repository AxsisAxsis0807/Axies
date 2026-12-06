# Architecture

AXIES is a client-only single-page application. Everything that can be computed locally is; there is no server, account system or telemetry.

## 1. Layers

```
app/            composition root: router, providers, shell
features/       pages and cross-cutting UI features (sharing, ads)
games/          game implementations + registry + shared runtime
core/           domain logic with no React rendering concerns
components/     reusable presentational UI
locales/        typed message catalogs
```

Dependency direction is one-way: `features → games → core`, and `features/components → core`. A game never imports a page; `core` never imports `features`.

### Composition root

`src/main.tsx` mounts `<App />`; `src/app/App.tsx` composes:

```
ErrorBoundary
  AppDataProvider          (persistence + settings + records)
    I18nProvider           (needs settings.language)
      ToastProvider
        RouterProvider     (routes, lazy pages)
```

`AppDataProvider` applies the resolved theme class to `<html>` and persists state changes. `I18nProvider` resolves `system | en | ja`, sets `document.documentElement.lang`, and exposes `t`, `formatNumber`, `formatDate`.

## 2. Routing

| Path | Page | Loading |
| --- | --- | --- |
| `/` | Home | eager |
| `/explore` | catalog, filters | lazy |
| `/games/:slug` | detail | lazy |
| `/games/:slug/play` | focus-mode runner | lazy |
| `/leaderboards` | per-game local table | lazy |
| `/statistics` | personal trends, coverage | lazy |
| `/profile` | guest profile, data tools | lazy |
| `/favorites` | starred tests | lazy |
| `/settings` | preferences | lazy |
| `/help`, `/about` | methodology, project | lazy |
| `*` | 404 | lazy |

A route-level error boundary catches render failures and offers a reload. `usePageMeta` owns `document.title`, description, canonical path and robots directives per page.

The play route renders **outside** `AppShell`: no sidebar, bottom nav, footer or ad slot exists during a measured run.

## 3. Data flow

```
user input → game component → finish(outcome)
                    │
                    ▼
             GameRunner.handleFinish
       ┌────────────┼─────────────┐
       ▼            ▼             ▼
  rankForScore  addRecord()   setResult()
                    │
                    ▼
          AppDataContext reducer
                    │
                    ▼
        storage adapter (localStorage)
```

- `outcome` is the game's only contract with the app: score, unit, direction, valid/invalid trials, metrics and last input method.
- `GameRunner` builds the immutable `ScoreRecord` (bucket fields, device class, settings, session duration) and computes previous best and rank *before* writing.
- `addRecord` sanitizes on write, trims to `MAX_RECORDS = 2000`, writes the whole versioned state, and keeps a pre-import backup slot.
- Read paths (`personalBest`, `bestInBucket`, `filterRecords`) are pure selectors; pages never mutate records.

Storage failures (quota, blocked storage, corrupt JSON) never crash the app. The adapter falls back to in-memory state and exposes `storageOk` so the result screen can report that nothing was saved.

## 4. Game runtime

`useGameSession` owns the lifecycle:

```
ready ──start()──▶ countdown ──▶ playing ──finish()──▶ result
  ▲                   │              │
  └──────reset()──────┴─abort()──────┴──▶ cancelled
                      └─visibility/blur──▶ invalid
```

- Countdown is 3 steps × 700 ms; the session start timestamp uses `performance.now()`.
- `finish()` is ignored outside `playing`, so late callbacks cannot double-save.
- `visibilitychange` to hidden or `window.blur` invalidates an active run. Pausing is intentionally unsupported: a paused reaction test would not be comparable.
- `beforeunload` warns while a run is active.
- Every timer is registered in a ref and cleared on phase exit and unmount. Game components additionally clear their own timers, animation frames and listeners.

A `GameRunner` also passes:

- `settings` — resolved per-game settings (`resolveSettings` merges persisted values with defaults and sanitizes option ids).
- `setHud` — live score/trial/progress updates.
- `sound` — Web Audio cues; disabled by preference, never required for play.
- `t` — the typed translator for in-game strings.

Game modules are lazy-loaded through `getGameComponent(id)` so opening one test does not download the other eleven. A `Suspense` skeleton covers the chunk load.

## 5. Registry

`GameDefinition` is the single source of truth for catalog copy keys, category, tags, supported devices/inputs, difficulty, duration, score unit/direction, rules and game versions, ranking support, settings schema, rank thresholds, accent colour and generated preview art.

Consumers derive everything from the catalog:

- Home recommendations and category counts
- Explore filters, sorting and search
- Related games
- Leaderboard game list and duration/rules options
- Game detail metadata and settings display
- Sitemap generation (`scripts/game-slugs.json` mirrors slugs)

Adding a game therefore touches the catalog, one lazy import, one component, locale keys and (optionally) a test — no page code.

## 6. Internationalization

`src/locales/en.ts` is the source of truth and exports a `MessageKey` union. `ja.ts` is typed as `Record<MessageKey, string>`, so a missing Japanese key fails typecheck. Components call `t(key, vars)`; only style data (tag ids, units, keycaps) is not translated.

Numbers and dates use `Intl` with the resolved locale. Content direction is LTR for both current locales.

## 7. Theming and styling

Tailwind consumes semantic CSS variables defined in `src/index.css`:

```
:root, [data-theme='light'] { ... }
[data-theme='dark'] { ... }
```

`--c-bg`, `--c-card`, `--c-ink`, `--c-muted`, `--c-line`, `--c-accent`, `--c-success`, `--c-warning`, `--c-danger` map into `tailwind.config.ts`. Category accents are fixed hex values per category so a game's identity survives theme changes.

## 8. SEO and static assets

- `usePageMeta` sets per-route metadata client-side; the static `index.html` carries site defaults and `noindex` until a production origin is configured.
- `scripts/generate-sitemap.mjs` reads `scripts/game-slugs.json` and writes `public/sitemap.xml` and `public/robots.txt` during `npm run build`.
- All art is code-generated SVG/CSS (`GameArt`, `Logo`, favicon). No third-party image assets, fonts or trackers are requested.

## 9. Failure modes

| Failure | Behaviour |
| --- | --- |
| Corrupt `localStorage` JSON | Caught; defaults restored; sanitizer drops invalid records |
| Schema version newer than app | Sanitized field-by-field instead of crashing |
| Quota exceeded on write | In-memory continues; `storageOk = false`; result shows save warning |
| Game chunk fails to load | Route error boundary / Suspense fallback |
| Unknown slug | 404 page |
| Tab hidden or unfocused mid-run | Run invalidated, no score saved |

## 10. What is intentionally absent

Backend, authentication, global rankings, remote config, ad SDK, analytics, service worker/offline shell and server-side rendering. Each is an extension point, not a hidden dependency.
