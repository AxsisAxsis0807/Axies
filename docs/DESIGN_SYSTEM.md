# Design System

AXIES should read as a measurement instrument, not an arcade: quiet surfaces, one confident accent, tabular numbers and no decoration that competes with a test.

## 1. Principles

1. **Measurement first.** During a run there is no navigation, no ad, no unrelated motion. Focus mode is a visual guarantee, not a setting.
2. **One accent per context.** Global actions use the brand violet; each category owns one accent used in art, cards and rank marks.
3. **Numbers are typography.** Scores use tabular figures, tight tracking and a clear unit. A score is never ambiguous about its unit or direction.
4. **Local honesty.** Copy states that data is stored on this device and that ranks are provisional. No fake counters, avatars or global tables.
5. **Calm by default.** Motion is short, purposeful and removed under `prefers-reduced-motion`.

## 2. Colour tokens

Defined as CSS custom properties in `src/index.css` and exposed to Tailwind in `tailwind.config.ts`.

| Token | Role |
| --- | --- |
| `--c-bg` | page background |
| `--c-surface` | recessed panels, inputs, HUD chips |
| `--c-card` | raised cards |
| `--c-ink` | primary text |
| `--c-muted` | secondary text, labels, placeholders |
| `--c-line` | borders and dividers |
| `--c-accent` | brand actions, focus, links |
| `--c-success` | valid hit, new best, saved |
| `--c-warning` | caution, provisional messaging |
| `--c-danger` | destructive actions, misses |

Themes: `system` (follows `prefers-color-scheme`), `light`, `dark`. `data-theme` is set on `<html>` by `AppDataProvider`; `system` removes the override so the media query applies.

Category accents (fixed, not theme-dependent):

| Category | Accent |
| --- | --- |
| General | `#9B8CFF` |
| Aim | `#6CC8F5` |
| Rhythm | `#D6A0FF` |
| Memory | `#42D6A4` |
| Fighting | `#F1C568` |
| Racing | `#F16C7D` |
| Strategy | `#79A6FF` |
| Input | `#5AD1C8` |
| Awareness | `#F0A26C` |
| Puzzle | `#B5E36B` |

Contrast: body text targets WCAG AA against its surface in both themes; muted text is reserved for secondary information and is not used for the only copy of a control label.

## 3. Typography

- System font stack (`ui-sans-serif`, `system-ui`, …). No webfont request.
- Display: `text-4xl`–`text-6xl`, `font-extrabold`, tight tracking, used only for the home headline.
- Page title: `text-2xl`/`text-3xl`, `font-semibold`, tight tracking.
- Section: `text-lg font-semibold`.
- Body: `text-sm leading-relaxed`.
- Labels: `text-[11px] uppercase tracking-[0.16em]` for eyebrows; `text-xs` for metadata.
- Numerals: `.tabular` (`font-variant-numeric: tabular-nums`) for scores, timers, trial counters and tables.

## 4. Spacing, radius, elevation

- Spacing follows Tailwind's 4 px scale. Page gutters: 16 px mobile, 24 px tablet, 32 px desktop.
- Radii: `rounded-lg` for chips, `rounded-control` (10 px) for buttons/inputs, `rounded-card` (16 px) for cards and art.
- Borders carry structure; shadows are minimal and used mainly for sticky surfaces and the mobile sheet.
- Content max width: `max-w-content` (1280 px). The play screen is narrower (`max-w-3xl`) to keep the target area reachable.

## 5. Layout

| Viewport | Navigation |
| --- | --- |
| `< 768px` | Sticky top bar (logo, settings, more) + fixed bottom nav with five primary destinations |
| `768–1279px` | 76 px icon rail with tooltips; labels visually hidden |
| `≥ 1280px` | 236 px labelled sidebar |

- `min-h-dvh` avoids mobile browser chrome jumps.
- Safe areas: `.safe-top`, `.safe-bottom`, and bottom padding `calc(… + env(safe-area-inset-bottom))`.
- The play route intentionally has no shell chrome and uses `pb` that keeps the arena above the home indicator.

## 6. Components

| Component | Notes |
| --- | --- |
| `Button` / `ButtonLink` | `primary`, `secondary`, `ghost`, `danger`; `sm`, `md`, `lg`; 44 px minimum touch target for primary actions |
| `Card`, `Badge`, `Stat`, `ProgressBar`, `Skeleton` | Shared surfaces and status display |
| `Select` | Native select for mobile ergonomics; labelled and 44 px tall |
| `Modal` | Portal, backdrop, Escape to close, focus trap and focus restore |
| `Toast` | Short-lived status feedback, `aria-live="polite"` |
| `EmptyState` | Icon, title, body and one action |
| `PageHeader`, `Breadcrumbs` | Page framing and navigation context |
| `GameCard`, `CategoryCard`, `GameArt` | Registry-driven catalog surfaces |
| `FavoriteButton` | Toggle with `aria-pressed` and localized label |
| `AdSlot` | Reserved, labelled placeholder; see `AD_INTEGRATION.md` |

## 7. Game surfaces

- Ready card: rules, settings, start button, "pausing is not supported" note.
- Countdown: large numeral, `aria-live="assertive"`, 700 ms steps.
- HUD: score + unit, trial counter, progress bar, status text, abort control.
- Arena: minimum 300 px tall, pointer-friendly targets, `touch-manipulation` to remove double-tap zoom, no text selection.
- Result: score as the visual anchor, new-best badge, rank with provisional note, metrics, play conditions, retry/leaderboard/explore, share card actions.

## 8. Motion

- Durations: 150 ms for state colour changes, 200–300 ms for entrances (`fade-in`, `pop-in`), pulse for waiting states.
- No parallax, autoplay video or looping decorative animation.
- `prefers-reduced-motion: reduce` disables non-essential animation; the Settings screen also offers an explicit reduced-motion preference.
- Countdown numerals still change under reduced motion (state, not decoration).

## 9. Accessibility

- Semantic landmarks: header, nav (`aria-label` per nav), main with `#main-content`, footer.
- Skip link as the first focusable element.
- Visible focus rings using `outline` + offset; optional `data-focus-rings` enhancement in Settings.
- Every icon-only control has an accessible name.
- Live regions for countdown, HUD status, notices and toasts.
- Colour is never the only carrier of state: labels and text accompany success/warning/danger.
- Targets are at least 44×44 px for primary touch actions.
- Language attribute updates with the locale; dates/numbers are localized.
- The modal traps focus and restores it to the trigger on close.

## 10. Writing style

Short, declarative, measurement-literate. Name the unit and direction ("lower is better") whenever a score appears. Avoid growth-hacking copy, invented social proof and promises the app cannot keep. Provisional ranks and local-only storage are stated wherever they could be misread.
