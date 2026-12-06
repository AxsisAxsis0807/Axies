# AXIES

**PLAY. MEASURE. MASTER.**

AXIES is a browser-based gamer skill measurement platform. It ships **12 working, playable tests** that measure distinct skills, stores every run locally, and gives each game its own independent ranking. There is deliberately **no combined "overall skill" score** — reaction speed, aim, rhythm, memory and the rest are measured and ranked separately.

This repository is the initial production foundation (v0.3.0): a complete front end with real measurement logic, persistence, i18n, accessibility work, tests and an advertising integration contract. It is not a static mockup.

---

## What works today

- **12 playable measurement games**, each with its own rules, settings, scoring unit and provisional rank bands.
- **Per-game leaderboards** filtered by input method, difficulty, duration, rules version and time period. Personal bests are bucketed the same way.
- **Local-first profiles**: guest name, avatar, favorites, run history, statistics, export/import and backup restore. No account or network request is required.
- **English and Japanese UI** from a single typed message catalog. No user-facing copy is hard-coded in components.
- **Responsive app shell**: bottom navigation on phones, compact icon rail on tablets, labelled sidebar on wide screens.
- **Light, dark and system themes**, reduced-motion support, safe-area handling, keyboard and pointer input.
- **Shareable result cards** rendered on Canvas in square, portrait and landscape formats.
- **Reserved ad slots** outside measurement. No ad script is loaded in this build.

## Stack

| Area | Choice |
| --- | --- |
| UI | React 19, TypeScript (strict), Vite 6 |
| Styling | Tailwind CSS 3 with CSS custom-property theme tokens |
| Routing | React Router 7, lazy-loaded pages and game modules |
| Icons | Lucide React |
| State | React context + a versioned `localStorage` adapter |
| Tests | Vitest + Testing Library (unit/component), Playwright (E2E) |
| Quality | ESLint (flat config), Prettier, GitHub Actions |

No animation library, state-management library, backend or ad SDK is included.

## Quick start

Requires Node.js **20.19+** (see `engines` in `package.json`).

```bash
npm ci
npm run dev          # http://localhost:3000
```

Production build and local preview:

```bash
npm run build        # regenerates sitemap, typechecks, builds to dist/
npm run preview
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server on `0.0.0.0:3000` |
| `npm run build` | Sitemap + `tsc --noEmit` + production bundle |
| `npm run preview` | Serve the built `dist/` |
| `npm run typecheck` | TypeScript only |
| `npm run lint` | ESLint |
| `npm run format` / `format:check` | Prettier |
| `npm test` | Vitest unit/component suite |
| `npm run test:e2e` | Playwright suite (Chromium, Firefox, WebKit, mobile Safari) |
| `npm run sitemap` | Regenerate `public/sitemap.xml` and `public/robots.txt` |

Set `VITE_ALLOWED_HOSTS` (comma-separated) when serving the dev server behind a proxy with a non-local hostname. Never use a wildcard allowlist.

## The 12 tests

| Test | Category | Measures | Unit |
| --- | --- | --- | --- |
| Reaction Time | General | Mean visual reaction latency | ms (lower) |
| Target Rush | Aim | Mean time per target | ms (lower) |
| Beat Accuracy | Rhythm | Mean timing error against a visual beat | ms (lower) |
| Visual Memory | Memory | Correct cells recalled | points (higher) |
| Tap Speed | Input | Taps per second in a fixed window | TPS (higher) |
| Choice Reaction | General | Correct choices per measured minute | cpm (higher) |
| 4-Key Accuracy | Rhythm | Note/chord accuracy | % (higher) |
| Command Input | Fighting | Correct command sequences per measured minute | cpm (higher) |
| Start Reaction | Racing | Mean start-signal reaction | ms (lower) |
| Route Planning | Strategy | Correct planning answers per measured minute | cpm (higher) |
| Visual Search | Awareness | Correct searches per measured minute | cpm (higher) |
| Shape Matching | Puzzle | Correct matches per measured minute | cpm (higher) |

Full scoring definitions live in [SCORING_SPEC.md](docs/SCORING_SPEC.md); rank bands and bucket rules in [RANKING_SPEC.md](docs/RANKING_SPEC.md).

## Repository layout

```
src/
  app/            router, navigation, providers
  components/     layout, UI primitives, game cards
  config/         site metadata
  core/
    audio/        Web Audio cues (synthesized, no assets)
    gameplay/     session lifecycle (countdown, invalidation, cleanup)
    i18n/         typed translation provider and labels
    input/        device and input-method detection
    scoring/      statistics, record selection, ranks
    storage/      schema validation, migrations, localStorage adapter
    timing/       performance.now() wrapper
    types.ts      domain types shared across the app
  features/       one folder per page + sharing + ads
  games/
    registry/     catalog, categories, lazy component map
    shared/       runner, result panel, gameplay utilities
    <category>/   the 12 game components
  locales/        en.ts (source of truth) and ja.ts
e2e/              Playwright specs
scripts/          sitemap generator + slug list
docs/             architecture, design, specs and guides
```

## Documentation

- [ARCHITECTURE.md](docs/ARCHITECTURE.md) — layers, data flow, lifecycle, extension points
- [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) — tokens, themes, components, accessibility
- [GAME_DEVELOPMENT_GUIDE.md](docs/GAME_DEVELOPMENT_GUIDE.md) — add a 13th test end to end
- [SCORING_SPEC.md](docs/SCORING_SPEC.md) — what each game records and why
- [RANKING_SPEC.md](docs/RANKING_SPEC.md) — buckets, provisional tiers, future online rankings
- [TESTING.md](docs/TESTING.md) — suites, commands, browser matrix and current results
- [AD_INTEGRATION.md](docs/AD_INTEGRATION.md) — ad slot contract and measurement-integrity rules
- [SECURITY.md](docs/SECURITY.md) — data handling, input validation, deployment headers
- [KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) — current limitations and planned work

## Status and limits

- Ranks are **provisional calibration bands**, not global percentiles.
- There is **no backend**: no global leaderboard, accounts or cross-device sync. "World" is an explicitly empty future scope, never fabricated data.
- Data is stored in this browser only. Clearing site data removes it; use export before clearing.
- Browser and display latency cannot be corrected by a web app. Scores are comparable within the same device/input bucket, not across them.

## License

No license file is included yet. Treat the code as proprietary until a license is chosen.
