# Known Issues and Limitations

Honest list for v0.3.0. Items marked **blocked** could not be verified in the current environment.

## Product scope

1. **No backend.** No accounts, cross-device sync, global leaderboards or verified runs. The "World" leaderboard scope is an explicit empty state. Adding it requires server-side attestation and a privacy design, not just a UI.
2. **Ranks are provisional.** Thresholds are hand-chosen calibration values (`rankProvisional: true`), not percentiles. They will change with real data.
3. **Guest only.** The public profile card is marked "coming soon"; there is no public URL, avatar upload or social graph.
4. **No daily challenge.** Home shows a clearly labelled "not available yet" card; no scores are collected for it.
5. **Registry is 12 of a planned larger catalog.** Home mentions 96+ as a direction, not a claim of existing tests. All displayed counts are derived from the real registry.

## Measurement and comparability

6. **Browser latency is uncorrected.** Display, compositor and input latency vary by device and browser. Scores are comparable within a device/input bucket, not across hardware.
7. **Device class is heuristic.** `detectDeviceClass` uses pointer/touch/screen signals; hybrid tablets and touch laptops may be classified as tablet. Device class is recorded but not a ranking bucket.
8. **Trial count is not a ranking dimension.** Duration, input, difficulty and rules version are buckets; trial count is stored in settings but does not split the bucket. Two Reaction Time runs with 5 and 15 trials are currently the same bucket. Documented in `RANKING_SPEC.md`; change deliberately if needed.
9. **No pause/resume.** Leaving the tab invalidates a run by design. Some users will find this strict; it protects comparability.
10. **Throughput is charged response-time based.** All five CPM games include reading/response time, with a 120 ms minimum for correct trials and 2000 ms minimum for incorrect trials; waiting and feedback are excluded. Floors and rank thresholds are provisional, and the system is not proof against all guessing or automation.
11. **Reaction bounds.** Responses < 120 ms and > 3000 ms are invalid and repeat the trial. The upper bound is a plausibility guard, not a physiological claim.
12. **Audio cues are synthesized.** Web Audio oscillators provide feedback; there are no audio files. Browsers may require a user gesture before audio starts; cues are optional and never block play.

## Verification gaps

13. **Playwright E2E did not run in this sandbox (blocked).** The Chromium headless shell fails to launch: `libglib-2.0.so.0`, `libnss3` and other system libraries are missing, and this container has no root/sudo to install them. Specs are committed and CI installs dependencies. Do not treat E2E as passing until it has run.
14. **Firefox, WebKit and mobile Safari untested locally (blocked).** Those browsers are not installed and no real iOS device is available. The layout targets them, but behaviour (especially touch and audio) is unverified there.
15. **Visual checks were limited to Chromium via a cloud browser.** Light theme, home, game detail, play and result were viewed. Dark theme, Japanese layout, ultra-narrow widths and every game's arena were not visually inspected in this pass.

## Technical debt

16. **Bundle warning.** The main JS chunk is ~546 KB (gzip ~163 KB) and Vite warns above 500 KB. Games and pages are lazy, but the shared shell + framework chunk is still large. A manual vendor split or further route splitting is the next step; do not optimise blindly without measuring.
17. **Client-side-only metadata.** Page titles/descriptions are set at runtime; social crawlers that do not execute JS see the static defaults. Prerendering is not implemented.
18. **Sitemap slugs are duplicated** in `scripts/game-slugs.json`. They are validated by a registry test indirectly, but a script could derive them from the catalog instead of a second list.
19. **`RankProgressBar` is a thin unused wrapper.** It is exported from `ResultPanel` but not used; remove it if no future rank-progress UI needs it.
20. **Japanese copy needs native review.** The catalog is complete and type-checked for parity, but tone and game terminology should be reviewed by a Japanese speaker before launch.
21. **No automated accessibility audit.** Focus, labelling and live regions were implemented deliberately, but no axe/Lighthouse run is part of CI yet.
22. **No formatting check in CI.** Prettier is configured; `format:check` is available but not enforced. Add it once the team agrees on formatting churn.
23. **Ad slots are placeholders.** No vendor, consent flow or CSP extension exists; enabling ads requires the checklist in `AD_INTEGRATION.md`.
24. **No license.** The repository has no LICENSE file; usage rights are undefined.
25. **No security contact.** Add one before public launch.

## How issues are prioritized

P0: incorrect scores, data loss, run not invalidated, broken core routes. P1: accessibility blockers, misleading ranking claims, storage failures. P2: visual polish, copy, bundle size, documentation gaps. Measurement integrity and honesty about data take precedence over feature breadth.

## Record capacity and unsaved results

The 2,000-record local limit remains. Completing another run at capacity no longer evicts the oldest record. The result is displayed as unsaved, does not update the saved personal best, and can be exported as a standalone single-run JSON backup. Import still replaces the current dataset with a reversible backup; it does not merge records. Browser download completion and real-device verification remain separate from generating the file.
