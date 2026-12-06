# Testing

## 1. Suites

| Suite | Tool | Location | What it covers |
| --- | --- | --- | --- |
| Unit / component | Vitest + Testing Library (jsdom) | `src/**/*.test.{ts,tsx}` | ranks, storage sanitize/import, record selection, registry integrity, locale parity, Home render |
| End-to-end | Playwright | `e2e/*.spec.ts` | routes, responsive overflow, preferences, reaction run, focus invalidation, abort |

## 2. Commands

```bash
npm test                    # Vitest, single run
npm run test:watch          # Vitest watch
npm run test:e2e            # all Playwright projects
npx playwright test --project=chromium
npx playwright test e2e/smoke.spec.ts -g "renders /"
npm run typecheck
npm run lint
npm run build
```

Playwright config:

- `testDir: ./e2e`
- `baseURL: http://127.0.0.1:4173`
- `webServer: npm run dev -- --port 4173` (reused when already running)
- projects: `chromium`, `firefox`, `webkit`, `mobile-safari`
- trace on first retry, screenshot only on failure

Install browsers with `npx playwright install` (add `--with-deps` on a fresh Linux CI image).

## 3. What the unit tests assert

- **Rank calculation** — tier boundaries for both directions, unranked fallback, progress, best rank.
- **Storage schema** — defaults, invalid field rejection, clamping, record ordering, favorites de-duplication, unknown/newer schema handling.
- **Import/export** — valid backup round-trip, corrupt JSON rejected, oversized arrays truncated, sanitized settings.
- **Record selection** — personal best per game/input, bucket isolation (duration, rules, input), period filtering, tie-breaks.
- **Registry integrity** — exactly 12 unique ids/slugs, every category present, playable games have a component, settings defaults are valid options, rules/game versions non-empty.
- **Locale parity** — `ja` implements every `en` key and vice versa; no empty strings.
- **Home page** — renders within the provider stack, shows catalog-derived counts and quick-play links.

## 4. What the E2E specs cover

`e2e/smoke.spec.ts`

- Every route renders a non-empty `<main>` with the expected heading and no uncaught page error.
- 404 for an unknown game slug.
- Game card → detail navigation.
- No horizontal overflow at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 px.
- Bottom navigation on phones, sidebar on desktop.
- Language switch (EN → JA) persists across reload.
- Theme switch persists; system default is honoured.
- No console errors on visited routes (allowing known browser noise).

`e2e/game.spec.ts`

- Complete a Reaction Time run (5 trials), see the result, the new-best badge and a saved local record.
- Blurring the page during an active run invalidates it and saves nothing.
- Aborting via Stop test → discard returns to the detail page without a record.

## 5. Current results

Last verified in this workspace (2026-12-05):

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Pass, 0 errors |
| `npm run lint` | Pass, 0 errors, 0 warnings (after cleanup) |
| `npm test` | Pass, 6 files / 32 tests |
| `npm run build` | Pass; sitemap + tsc + Vite bundle |
| Playwright (Chromium) | **Not run in this sandbox** — the Chromium headless shell cannot launch because the container lacks system libraries (`libglib-2.0.so.0`, `libnss3`, …) and root/sudo is unavailable to install them. The specs are ready; run them in CI or a normal workstation. |
| Playwright (Firefox/WebKit/mobile Safari) | **Not run** — browsers not installed; no real iOS device available |

The app itself was exercised manually in a Cloud browser: home, game detail, a complete measured Reaction Time run (result, save, rank, share card controls), and route navigation. That manual pass found and fixed two issues: a missing upper bound that let an implausibly slow trial inflate a reaction average, and a misleading detail-page heading.

Do not report E2E as passing until it has actually run.

## 6. Manual QA checklist

Use a phone-sized viewport and a desktop viewport:

- [ ] Home loads in both themes; no horizontal scroll.
- [ ] Bottom nav (phone) / sidebar (desktop) reach every destination.
- [ ] Explore filters, sort and search update results.
- [ ] Each game can start, be played to a result, and be replayed.
- [ ] Keyboard-only play works (Tab, Space/Enter, arrow/letter lanes).
- [ ] Early tap invalidates the trial; tab switch invalidates the run.
- [ ] Result: new-best logic, rank note, metrics, conditions, share card download.
- [ ] Leaderboards: game/input/difficulty/duration/rules/period filters.
- [ ] Profile: name/avatar save, export downloads JSON, import restores, delete asks for confirmation.
- [ ] Settings: theme, language, motion, sound, keybinds, per-game settings.
- [ ] Refresh keeps theme, language, profile, settings and records.
- [ ] Private/incognito with storage blocked: app still runs, shows save warning.

## 7. Test data hygiene

Tests use synthetic records only. No seed player, fake leaderboard or fabricated population data is committed. The E2E reaction run writes to a fresh browser context and does not touch a real user's storage.

## 8. CI

`.github/workflows/ci.yml` runs typecheck, lint, unit tests and build on pushes and pull requests, then a Chromium E2E job with `npx playwright install --with-deps chromium`. Artifacts (traces/screenshots) are uploaded on failure. CI is the supported path for E2E because it can install browser dependencies.
