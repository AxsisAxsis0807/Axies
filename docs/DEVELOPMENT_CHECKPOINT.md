# Axies — Development checkpoint 022
Date: 2026-12-07 JST
Product candidate unchanged: 222ee8fdc0773cf28e2c58c45257ed11c3cc6e62, fix/020-timing-boundaries.
Diagnostic-only branch audit/022-root-causes SHA aa46f6175cd0776b03b9b3b76a411ee8ee69ab1a. CI 47778635904: 7/7 defect witnesses reproduced (not fixed); first run failed shallow-history guard, fixed audit workflow only. Product branch unchanged; no merge/deploy. See docs/ROOT_CAUSES_022.md. Parent checkpoint/021. Next fix actual reproduced implementation defects, dependency upgrade, obtain approval for new scoring/retention policy; convert witnesses to regression tests.
## Historical checkpoint and standing requirements
# Axies — Development checkpoint 021
Date: 2026-12-07 JST
Audited implementation (unchanged): 222ee8fdc0773cf28e2c58c45257ed11c3cc6e62
Candidate fix/020-timing-boundaries. Work branch feat/accessible-game-library and draft PR #1 remain 017 fbbfe8134c2e5ca1bacc39154cfb781a09ed5ad1. Previous checkpoint/020.
CI 47711000751: 138 unit +4x154 E2E =754 passes. Audit-only dependency run 47769884086: 2 critical +1 moderate affected dev packages, production-only 0; Vitest 4.1.12 suggested by npm. Formal ten-scope report docs/AUDIT_REVIEW_021.md: 1 PASS, 6 FAIL, 3 BLOCKED, no-go. No product changes, no merge or deployment. Next load exact candidate and report; address security and scoring/data/UI findings without changing unapproved scoring policies. Codex independent review pending.

## Historical checkpoint and standing requirements
# Axies — Development checkpoint 020
Date: 2026-12-07 JST
Candidate branch fix/020-timing-boundaries
Exact candidate SHA: 222ee8fdc0773cf28e2c58c45257ed11c3cc6e62
Parent fix/019-storage-lock 60d78591c37c0011bb0815ec877011d819cd10e9
Work branch feat/accessible-game-library remains 017 fbbfe8134c2e5ca1bacc39154cfb781a09ed5ad1
Previous: checkpoint/019. 018 verified 742 executions; 019 verify and three browser jobs success, final mobile result not certified. 020 timing/RAF/chord repairs, 7 files; CI 47711000751. See docs/AUDIT_REPAIR_020.md. Check candidate refs and exact run logs on resume. No merge/release. Formal audits outstanding.
## Historical checkpoint and standing requirements
# Axies — Development checkpoint 019
Date: 2026-12-07 JST
Candidate branch fix/019-storage-lock
Exact implementation SHA: 60d78591c37c0011bb0815ec877011d819cd10e9
Parent candidate fix/018-score-display-storage b26978322e214d970300f89581fe2883a5b39e36
Work branch feat/accessible-game-library remains 017 fbbfe8134c2e5ca1bacc39154cfb781a09ed5ad1
Previous checkpoint: checkpoint/018.
017 verified all 675 test executions; 018 verify 130 unit tests, E2E pending; 019 CI 47710370922 snapshot in docs/AUDIT_REPAIR_019.md. 9 changed files, Web Locks + async storage outcomes and race test. On resume verify all refs and exact CI. No merge or release.
## Historical checkpoint and standing requirements
# Axies — Development checkpoint 018
Date: 2026-12-07 JST
Candidate branch: fix/018-score-display-storage
Exact candidate SHA: b26978322e214d970300f89581fe2883a5b39e36
Work branch feat/accessible-game-library stays at fbbfe8134c2e5ca1bacc39154cfb781a09ed5ad1 (017) to preserve running CI. Previous: checkpoint/017.
Candidate CI: 47710012272. Base CI: 47709602385. No merge/deploy. 15 files changed, 2 commits, read docs/AUDIT_REPAIR_018.md. On resume check BOTH branches and both runs; don't overwrite candidate with previous work SHA. Fix candidate failures before promoting, only fast-forward if expected head unchanged and evidence captured. Formal audits outstanding.

## Historical checkpoint and standing requirements
# Axies — Development checkpoint 017
Date: 2026-12-07 JST
Exact implementation SHA: fbbfe8134c2e5ca1bacc39154cfb781a09ed5ad1
Branch: feat/accessible-game-library
Previous: checkpoint/016
Draft PR: https://github.com/AxsisAxsis0807/Axies/pull/1
No merge/deploy. Read docs/AUDIT_REPAIR_017.md. Previous exact SHA passed 123 unit tests and Chromium 137/137; other browser jobs cancelled by superseding push. Current rhythm cue fixes and four simulated-clock component tests committed; CI 47709602385 results not yet certified. Scoring formulas unchanged. Load/compare current branch and verify CI before next changes. Formal audit pending.

## Historical checkpoint and standing requirements
# Axies — Development checkpoint 016
Date: 2026-12-07 JST
Work branch: feat/accessible-game-library
Exact saved implementation SHA: 6c50c8d5e9c275024702c3c14805976d969baa16
Previous checkpoint: checkpoint/015
Draft PR: https://github.com/AxsisAxsis0807/Axies/pull/1
No merge or deploy.
Three repair commits, 15 files +427/-69. Prior checkpoint 015 final CI passed 620 test executions. Intermediate 123 unit tests/typecheck/lint/build passed, latest CI 47709059745 not yet certified. Read docs/AUDIT_REPAIR_016.md. Storage stale snapshot and staged backup repairs, Visual Search progression, rapid input corrections, 12-game completion test coverage (rhythm no-input paths), two browser storage cases. Formal audits and residual scoring/real-device issues outstanding. Before next edits compare exact work SHA and inspect current CI; do not cancel simply to poll.

## Historical checkpoint and standing requirements
# Axies — Development checkpoint 015
Date: 2026-12-06 JST
Work branch: feat/accessible-game-library
Exact saved implementation SHA: 11d3d1e3b518db4d0c44751f77b21d8957930a9a
Previous checkpoint: checkpoint/014
Draft PR: https://github.com/AxsisAxsis0807/Axies/pull/1
No merge or deploy.
Repair continuation: docs/AUDIT_REPAIR_015.md. Prior 4-browser CI 500/500 pass; latest 120 unit tests + type/lint/build pass, current browser matrix pending. Lossless primary protection, explicit recovery, backup/deletion verification and condition-specific personal summaries added. Remaining blockers and decisions documented. Load and verify head before next edits. Do not cancel CI simply to check status. Formal ChatGPT ten-round and independent Codex ten-round approval still outstanding.

## Previous checkpoint and standing requirements
# Axies — Development checkpoint 014
Date: 2026-12-06 JST
Exact saved implementation SHA: ed5a91202c34c5a11cced4e32b478946fa897ac3
Work branch: feat/accessible-game-library
Draft PR #1: https://github.com/AxsisAxsis0807/Axies/pull/1
Previous checkpoint: checkpoint/013 (unchanged).
46 changed files across four repair commits; no merge/deploy. Final CI 47649982066 verify passed 111 unit tests, typecheck/lint/build; four browser jobs pending at snapshot unless recorded otherwise in audit. Main 501.03 kB vs 1061.60 kB. All 15 catalogs preserved. Ten-scope re-audit report docs/AUDIT_REPAIR_014.md, verdict FAIL/BLOCKED. Load this checkpoint and compare branch before next edits; do not cancel current CI merely to poll. Review remaining blockers in report. No independent Codex run yet.

## Historical checkpoint and standing requirements
# Axies — Development checkpoint 013
Date: 2026-12-06 JST
Exact audited implementation SHA: d9905ada623ab9ce7e459afd6ff4de480bb0bdb5
Work branch: feat/accessible-game-library
Draft PR #1: https://github.com/AxsisAxsis0807/Axies/pull/1
Previous checkpoint: checkpoint/012
No implementation edits, merge or deployment.
Whole-project audit: docs/AUDIT_SLOT_012.md on this checkpoint. Verdict FAIL/BLOCKED (1 scoped PASS, 6 FAIL, 3 BLOCKED). Exact current CI 99 unit + 124 Chromium E2E pass; 15 catalogs/9510 keys structural pass. Audit identified scoring, input/bucket, import/backup and localization defects; remaining device, performance and independent checks blocked. Next: repair confirmed defects preserving historical rules/records, agree any scoring formula changes, then revalidate exact final SHA and obtain independent review before owner-authorized merge.

## Previous checkpoint and standing requirements
# Axies — Development checkpoint 012
Date: 2026-12-06 JST
Work branch: feat/accessible-game-library
Exact saved implementation SHA: d9905ada623ab9ce7e459afd6ff4de480bb0bdb5
Base: freebuff/54161cfef4672c15fc7de7f3 @ ad230098005df08d042605aea2bd4ab8f3250c4f
Draft PR: https://github.com/AxsisAxsis0807/Axies/pull/1
Previous checkpoint: checkpoint/011 (unchanged).
No merge or deploy performed.

## Session result
Added Turkish and Vietnamese catalogs, 634 canonical keys each; enabled both on draft branch. All 15 primary locale catalogs now authored and enabled. Read back all 15 exact committed files: 9510 entries total including English, each has 634 unique keys; no missing/extra keys, duplicate entries, empty values or mismatched interpolation placeholders. Structural completeness is not proof of translation accuracy or complete visible UI localization. Added locale negotiation and 15-target equality tests, tr-TR and vi-VN five viewport cases and translated home/settings/game smoke and manual override persistence tests. The matrix now covers 15 locales x 5 widths x 11 routes = 825 planned route/locale/width checks for document lang, dir, visible heading and overflow. No paid translation service, no scoring or game logic changes.

## CI evidence
Previous SHA 2c32532f1b93e63e2fd6e46d25c701ec46085c0c: run 47638681043 verify job 146047790264 success; Chromium job 146047952486 success, log reports 112 passed (1.9m), including Arabic physical input order test, settings keybind and gameplay lane order. Current SHA d9905ada623ab9ce7e459afd6ff4de480bb0bdb5: push run 47639749810 in progress at verification. Remote work branch compared identical to SHA. No local browser tests executed. Release BLOCKED pending final CI, native translation review, visible hardcoded strings, full visual and real-device checks, ranking fairness issue and independent ten-round audit. Public preview unchanged.

## Next actions
Let current CI complete without canceling it. Diagnose failures with evidence. Conduct comprehensive UI/UX and localization audits: all 15 languages including RTL, both themes, all game routes and in-play/results, share cards, accessibility, large text and native font shaping, Firefox/WebKit/real mobile, locale SEO and hardcoded strings. Assess bundle size from 15 statically imported catalogs and optimize with evidence if appropriate. Resolve existing ranking fairness issue without altering approved scoring spec. Ten-round pre-merge audit and owner approval mandatory; save each session. 47-locale expansion is future scope, not required to complete this 15-locale phase.

## Historical checkpoint and standing requirements
# Axies — Development checkpoint 011
Date: 2026-12-06 JST
Work branch: feat/accessible-game-library
Exact saved implementation SHA: 2c32532f1b93e63e2fd6e46d25c701ec46085c0c
Base: freebuff/54161cfef4672c15fc7de7f3 @ ad230098005df08d042605aea2bd4ab8f3250c4f
Draft PR: https://github.com/AxsisAxsis0807/Axies/pull/1
Previous checkpoint: checkpoint/010 (unchanged).
No merge or deploy performed.

## Session result
Added Hindi and Modern Standard Arabic message catalogs, 634 canonical keys each; read back committed files and verified 1268/1268, no missing/extra keys, blanks or placeholder mismatches. Enabled hi/ar on draft branch. Added five viewport tests across 11 routes per locale, document direction checks across all enabled locales, translated home/settings/game smoke tests for hi-IN, ar-SA and ar-EG including manual override/reload/system preference direction. Retained physical LTR gameplay surface, tagged it for regression test, preserved left-to-right D/F/J/K settings grid, mirrored back icon and switch position for RTL and used logical skip-link inset. Added Arabic E2E test checking actual keybind and four gameplay lane bounding-box order. Arabic full visual shaping, mixed-direction labels, and all actual game controls remain unverified; current tests are not proof of complete RTL or native translation quality. No game scoring/timing changes or paid API. 13 of 15 target catalogs authored; tr and vi remain.

## CI evidence
Previous SHA 1b15fa5464c0da814b44316d1f800af8ab9b9fda run 47637363263: verify job 146043544089 success; Chromium job 146043724105 success, log reports 98 passed (2.1m). Previous narrow German settings failure resolved on that SHA. Latest SHA 2c32532f1b93e63e2fd6e46d25c701ec46085c0c push run 47638681043 in progress at verification. Remote work branch compared identical to SHA. No local browser tests executed. Release BLOCKED pending current/full CI, native review, visual and real-device checks, fairness issue and independent ten-round audit. Public preview unchanged.

## Next actions
Check CI; fix RTL or other failures with evidence. Add Turkish and Vietnamese. Ensure final CI finishes without cancellation, 15 x 5 viewport checks, dark/light, Firefox/WebKit/real mobile, share cards, untranslated hardcoded strings, accessibility, SEO, ranking fairness and physical game geometry. Save checkpoints and enforce ten-round audit and owner approval before merge.

## Historical checkpoint and standing requirements
# Axies — Development checkpoint 010
Date: 2026-12-06 JST
Work branch: feat/accessible-game-library
Exact saved implementation SHA: 1b15fa5464c0da814b44316d1f800af8ab9b9fda
Base: freebuff/54161cfef4672c15fc7de7f3 @ ad230098005df08d042605aea2bd4ab8f3250c4f
Draft PR: https://github.com/AxsisAxsis0807/Axies/pull/1
Previous checkpoint: checkpoint/009 (unchanged).
No merge or deploy performed.

## Session result
Added Russian and Indonesian catalogs (634 canonical keys each). Read back exact files at catalog commit 4d6909e80242cccc86e1e8d27ffe835800587e32: 1268/1268 keys, zero missing/extra keys, blanks or placeholder mismatches. Enabled ru/id in draft. Added locale negotiation tests (including legacy in-ID), five viewport checks across 11 routes per locale, and translated home/settings/Beat Accuracy with manual override persistence tests. Eleven of 15 catalogs authored; four remain (hi, ar, tr, vi). No game scoring changes, no paid translation API.
Previous nine-locale E2E revealed 2px document overflow on de-DE /settings at width 320, repeated across retries. Final commit hardens settings grid, input widths, text wrapping, per-game details, and volume slider/button stacking at mobile widths; adds targeted German 320px expanded-details regression with overflow diagnostics. Exact offending element has not been independently identified; runtime fix unconfirmed. Existing 1px tolerance unchanged. No overflow clipping added.

## CI evidence
Previous SHA 64934d0858ed1085381733a2eea4d1e6db7a2bce run 47636860400: verification job 146041967612 success; Chromium job 146042161405 completed failure, 84 passed, 1 failed (German 320px settings expected <=1px, actual 2px). Prior reaction-time end-to-end regression now passed. Catalog commit run 47637304631 in progress at last check, superseded by layout fix. Latest SHA 1b15fa5464c0da814b44316d1f800af8ab9b9fda push runs [{"id":47637363263,"status":"in_progress","conclusion":null}] at checkpoint. Remote work branch identical to final SHA. No local browser execution.
Release BLOCKED by pending CI, native/visual/real-device checks, ranking fairness and independent ten-round audit. Public preview unchanged.

## Next actions
Check latest CI and resolve failures. Add Hindi and Arabic (RTL review essential), then Turkish and Vietnamese. Verify all 15 x 5 viewport combinations without canceling final full CI, light/dark, Firefox/WebKit/real devices, game geometry, share cards, hardcoded strings, accessibility and SEO. Preserve scoring specs and prior checkpoints; require ten-round audit and owner approval before merge.

## Historical checkpoint and standing requirements
# Axies — Development checkpoint 009
Date: 2026-12-06 JST
Work branch: feat/accessible-game-library
Exact saved implementation SHA: 64934d0858ed1085381733a2eea4d1e6db7a2bce
Base: freebuff/54161cfef4672c15fc7de7f3 @ ad230098005df08d042605aea2bd4ab8f3250c4f
Draft PR: https://github.com/AxsisAxsis0807/Axies/pull/1
Previous checkpoint: checkpoint/008 (unchanged).
No merge or deploy performed.

## Session result
German and French catalogs added (634 canonical keys each). Read back files at catalog commit 49c8709473226c7e3f908316bf359bd50e248648: 1268/1268, zero missing/extra keys, blank strings or mismatched placeholders. Enabled de/fr on draft branch. Added five viewport checks across 11 routes per locale, mobile-width translated content and manual override persistence tests for de-DE, fr-FR, fr-CA. Updated storage tests to cover all LANGUAGE_PREFERENCES rather than hardcoding formerly unsupported fr. Updated negotiation tests and docs. 9/15 catalogs authored, six remain. No game logic or scoring changes; native review and full layout testing pending.
Previous Korean E2E had 71 pass, 1 fail. Source inspection confirms ResultPanel uses Run complete and game title, not Result as expected by old test. Final commit updates result assertion to actual completion text, heading and replay button while retaining best, valid trials, persistence and leaderboard checks. Runtime repair unconfirmed.

## CI evidence
Korean SHA c191ead22d984edfc850bbfe56b840c226989ef4: run 47636453539 verify job 146040644347 success; Chromium job 146040802413 failed, 71 passed and 1 failed at e2e/game.spec.ts:22 waiting for exact Result text (all retries). Prior link selector failures no longer present. Catalog commit push run 47636806064 in progress at last check, superseded by final test repair. Latest SHA 64934d0858ed1085381733a2eea4d1e6db7a2bce: push runs [{"id":47636860400,"status":"in_progress","conclusion":null}] at checkpoint. Remote work branch identical to final SHA. No local browser tests. Release BLOCKED: final CI, native/visual/real-device tests, scoring fairness issue and ten-round independent audit pending. Public preview unchanged.

## Next actions
Check final CI and resolve remaining failures. Add ru, id, hi, ar, tr, vi. Keep locale coverage and manual preference tests maintainable. Run final full CI without cancellation; validate 15 x 5 viewport combinations, dark/light, Firefox/WebKit/real mobile, RTL, share cards, hardcoded UI, accessibility, SEO, scoring and game geometry. Save checkpoints; require ten-round audit and owner approval before merge.

## Historical checkpoint and standing requirements
# Axies — Development checkpoint 008
Date: 2026-12-06 JST
Work branch: feat/accessible-game-library
Exact saved implementation SHA: c191ead22d984edfc850bbfe56b840c226989ef4
Base: freebuff/54161cfef4672c15fc7de7f3 @ ad230098005df08d042605aea2bd4ab8f3250c4f
Draft PR: https://github.com/AxsisAxsis0807/Axies/pull/1
Previous checkpoint: checkpoint/007 (unchanged).
No merge or deploy performed.

## Session result
Added Korean catalog for all 634 English keys, verified exact committed files: 634/634 keys, zero missing, extra, empty, or placeholder mismatches. Enabled ko on draft branch. Added locale negotiation tests, five viewport checks across 11 routes and Korean home/settings/game instructions smoke test. Seven of 15 catalogs authored; eight remain. Native language reviews and complete visual validation pending.
Corrected two old E2E selectors from button to link for Start measured run, matching actual ButtonLink on GameDetailPage. Added 200ms wait after green to test valid reaction rather than the intentional <120ms rejection, and wait-state assertion between trials. This changes tests, not game rules. New CI must confirm repair. No scoring/gameplay changes.

## CI evidence
Previous Chinese SHA c1cb4b4dbbe26812bf959c009e4c267f7c4d57e9: run 47635851223 verify job 146038799542 completed success for npm ci, typecheck, lint, unit tests, build. Chromium job 146038942265 completed failure: 64 passed, 2 failed, both waiting for getByRole('button', {name:'Start measured run'}) which is actually a link. All previous localization checks in this run passed; no claim of complete UI visual coverage. Portuguese Chromium run canceled, not pass. Current SHA c191ead22d984edfc850bbfe56b840c226989ef4: push run 47636453539 in progress at verification. Remote work branch compared identical to SHA. No local browser tests executed this session. Release BLOCKED until complete browser checks, native review, scoring fairness issue and independent ten-round audit resolved. Preview unchanged.

## Next actions
Check CI and resolve remaining failures. Add German and French next, then Russian, Indonesian, Hindi, Arabic, Turkish and Vietnamese. Preserve all 15 targets and previous accepted specifications. Final full CI must complete without superseding run, all 15 x 5 viewport combinations, actual Safari/Firefox/mobile, dark/light, RTL, share cards, hardcoded copy, accessibility, SEO, rankings and game input geometry. Save checkpoints and enforce ten-round audit before merge.

## Historical checkpoint and standing requirements
# Axies — Development checkpoint 007
Date: 2026-12-06 JST
Work branch: feat/accessible-game-library
Exact saved implementation SHA: c1cb4b4dbbe26812bf959c009e4c267f7c4d57e9
Base: freebuff/54161cfef4672c15fc7de7f3 @ ad230098005df08d042605aea2bd4ab8f3250c4f
Draft PR: https://github.com/AxsisAxsis0807/Axies/pull/1
Previous checkpoint: checkpoint/006 (unchanged).
No merge or deploy performed.

## Session result
Added independent Simplified Chinese (zh-Hans) and Traditional Chinese (zh-Hant, Taiwan-oriented) catalogs for all 634 English keys each. Read back exact committed files: 1268/1268 total, no missing/extra keys, empty values or placeholder mismatches. Enabled both on draft branch, updated typed catalog registry and negotiation tests. Added five viewport tests for each script across 11 routes and zh-CN/zh-TW/zh-HK browser tests for correct script selection, translated content, manual override persistence and return to system preference. Existing script mapping handles zh-MO and explicit script priority. Traditional Chinese uses region-specific vocabulary (e.g. 滑鼠, 空白鍵), not mere character substitution. Hong Kong terminology and native language reviews pending. Six of 15 catalogs authored; nine remain. No scoring/gameplay changes. No paid API.

## CI evidence
Previous Portuguese SHA 6bac799a303cb149eee67b342ed21bd160e75730: run 47635576472 verify job 146037905913 completed success (npm ci, typecheck, lint, unit tests, build). Chromium job 146038048336 in progress at last check. Spanish run 47635344912 Chromium was canceled. Repeated pushes can cancel prior CI runs; no canceled run counted as pass. Current SHA c1cb4b4dbbe26812bf959c009e4c267f7c4d57e9: push run 47635851223 pending at verification. Remote work branch compared identical to SHA. No local browser tests executed this session. Release BLOCKED by incomplete browser/native review, scoring fairness issue and independent ten-round audit. Preview unchanged.

## Next actions
Check CI and resolve failures; add Korean, then remaining eight primary catalogs. Maintain separate Chinese scripts. Let final full CI complete without superseding the run; confirm all 15 x 5 viewport checks and actual Safari/Firefox/mobile, dark/light, RTL, share cards, hardcoded copy, accessibility, SEO, ranking/game input geometry. Save checkpoints and enforce ten-round audit before merge.

## Historical checkpoint and standing requirements
# Axies — Development checkpoint 006
Date: 2026-12-06 JST
Work branch: feat/accessible-game-library
Exact saved implementation SHA: 6bac799a303cb149eee67b342ed21bd160e75730
Base: freebuff/54161cfef4672c15fc7de7f3 @ ad230098005df08d042605aea2bd4ab8f3250c4f
Draft PR: https://github.com/AxsisAxsis0807/Axies/pull/1
Previous checkpoint: checkpoint/005 (unchanged).
No merge or deploy performed.

## Session result
Added Brazilian Portuguese catalog for all 634 English keys; verified exact committed files: 634/634, no missing/extra keys, empty values or placeholder mismatches. Enabled pt-BR in draft branch, updated typed catalog registry and locale negotiation tests. Added pt-BR to five viewport tests across 11 routes and translated text smoke test. Replaced two-character expected language assumption with explicit full BCP47 expected tags to accommodate pt-BR and future Chinese scripts. Updated localization documentation. No scoring or gameplay code changed. Native review, hardcoded strings, runtime and UI validation pending. Four of 15 target catalogs authored; 11 remain.

## CI evidence
Previous Spanish SHA 8a36665ea4f0647a4f410dbdf590ba6cd4d8a4fd: run 47635344912 verify job 146037150498 completed success (npm ci, typecheck, lint, unit tests, build). Chromium job 146037273793 still in progress at latest check. Phase 1 run 47635099581 Chromium job was canceled, not a pass.
Current SHA 6bac799a303cb149eee67b342ed21bd160e75730: push CI run 47635576472 pending at save. Remote work branch compared identical to SHA. No local runtime checks executed this session. Release BLOCKED: browser coverage, native review, scoring fairness issue and independent ten-round audit remain outstanding. Public preview unchanged.

## Next actions
Check current CI and browser evidence; diagnose failures. Add zh-Hans and zh-Hant catalogs, then Korean. Preserve Chinese regional script distinctions, all 15 targets and previous accepted specifications. Extend viewport/browser tests for each locale; verify RTL and LTR game geometry, dark/light, share cards, hardcoded copy, accessibility, SEO. Save checkpoint and require ten-round audit before merge.

## Historical checkpoint and standing requirements
# Axies — Development checkpoint 005
Date: 2026-12-06 JST
Work branch: feat/accessible-game-library
Exact saved implementation SHA: 8a36665ea4f0647a4f410dbdf590ba6cd4d8a4fd
Base: freebuff/54161cfef4672c15fc7de7f3 @ ad230098005df08d042605aea2bd4ab8f3250c4f
Draft PR: https://github.com/AxsisAxsis0807/Axies/pull/1
Previous checkpoint: checkpoint/004 (unchanged).
No merge or deploy performed.

## Session result
Added Spanish catalog for all 634 existing English keys; fetched back exact committed files and verified 634/634, no missing/extra keys, empty values or interpolation placeholder mismatches. Enabled es on the draft branch, catalog registry is typed and tests now iterate all enabled catalogs. Added es-MX browser locale to five viewport E2E tests across 11 routes and Spanish text smoke test. Updated status copy in en/ja to reflect multilingual interface. No machine translation service or paid API. Spanish translation is authored, not native-reviewed; UI coverage and correctness remain unverified at runtime. No claims of full localization, since hardcoded strings and result cards still need audit. Remaining 12 catalogs (pt-BR, zh-Hans, zh-Hant, ko, de, fr, ru, id, hi, ar, tr, vi) not enabled.

## CI evidence
Phase 1 SHA 493f1ca55015170d0de8bbd731c83d1df8c7ac51: run 47635099581 verify job 146036302673 completed success: npm ci, typecheck, lint, unit tests, build. Chromium job 146036464823 was still in progress at latest check.
New SHA 8a36665ea4f0647a4f410dbdf590ba6cd4d8a4fd: push CI run 47635344912 pending at save. No local runtime tests performed. Remote work branch comparison identical to this SHA. Ten-round audit not completed and scoring-bucket issue still open. Release BLOCKED. No change to live preview.

## Next actions
Review new CI and previous E2E; fix failures with evidence. Next catalog pt-BR, then Chinese scripts and Korean; keep all 15 targets, no incomplete catalog activation. Extend viewport test to each added locale and actual mobile/WebKit/Firefox tests, dark/light, long strings and RTL; result sharing and hardcoded copy audit. Preserve ranking and input geometry. Follow prior mandatory checkpoint and 10-round audit workflow.

## Historical checkpoint and standing requirements
# Axies — Development checkpoint 004
Date: 2026-12-06 JST
Work branch: feat/accessible-game-library
Exact saved implementation SHA: 493f1ca55015170d0de8bbd731c83d1df8c7ac51
Base: freebuff/54161cfef4672c15fc7de7f3 @ ad230098005df08d042605aea2bd4ab8f3250c4f
Draft PR: https://github.com/AxsisAxsis0807/Axies/pull/1
Previous checkpoint: checkpoint/003 (unchanged).
No merge or production deploy performed.

## New owner-approved direction
- Prioritize 15 main locales (en, ja, es, pt-BR, zh-Hans, zh-Hant, ko, de, fr, ru, id, hi, ar, tr, vi); 47-locale expansion later.
- Follow device/browser preferences automatically, manual override and persistence, fallback to English, stable responsive UI and unchanged game geometry/scoring.
- Test each enabled locale at 320/390/768/1024/1440 px and all major screens, with RTL, translated strings and real devices before release.
- Preview https://axies-dr65vc-preview.freebuff.site/ opened successfully in private Safari and mobile data according to owner; independent access and exact deployed SHA not verified. Production untouched by this session.
- Freebuff reported .npmrc and build-directory fix, but the base branch is still identical to original SHA; those changes are not confirmed committed. Do not overwrite its published workspace.

## This session
15 files committed and remote work branch confirmed identical to 493f1ca55015170d0de8bbd731c83d1df8c7ac51. Locale target registry/ordered detection/script matching, manual preference validation, document language/direction, wrapping controls/sidebar, logical select positioning, LTR wrapper around active game, unclamped quick card descriptions, new unit and E2E tests. Fixed four invalid Testing Library exact properties from previous CI. Added docs/LOCALIZATION.md.
Only en/ja are enabled; 13 other catalogs not yet authored or enabled. No claims of completed RTL, layout or translation verification. New E2E tests cover current two locales and manual override; no local tests executed by this session. Push CI run 47635099581 was queued at verification. Existing scoring-bucket fairness finding unresolved. Ten-round audit not completed; release BLOCKED. Continue with actual CI results, translations, full UI/RTL and physical input regression tests, share cards, SEO and independent audit.

## Prior approved requirements and workflow (historical state follows)
# Axies — Development checkpoint 003
Date: 2026-12-06 (JST)

## Restore coordinates
- Repository: AxsisAxsis0807/Axies
- Work branch: feat/accessible-game-library
- Exact saved implementation SHA: 995dc6e6c31f03ada2e2329da51346a27d3a9fbb
- Base: freebuff/54161cfef4672c15fc7de7f3 @ ad230098005df08d042605aea2bd4ab8f3250c4f
- Draft PR: https://github.com/AxsisAxsis0807/Axies/pull/1
- Checkpoint branch: checkpoint/003 (keep unchanged after recording)
- This checkpoint branch adds this document to the exact saved implementation; the parent commit is the code snapshot.
- No merge or production deployment approved or performed.

## Owner-approved direction
- Make the entry point casual and accessible; keep measurement precision and advanced information behind optional details.
- Categories are headings, never folders or collapsed game lists. Show playable games directly; GENERAL first.
- Retain ten categories: GENERAL, AIM, RHYTHM, MEMORY, FIGHTING, RACING, STRATEGY, INPUT, AWARENESS, PUZZLE.
- Target 96 genuinely distinct games; exact remaining game specifications and allocation still need confirmation against prior design.
- GENERAL has NO category playlist. Nine other categories each have an official sequential playlist.
- Individual rankings remain separate by game and applicable rules/input. Playlist rankings are separate per playlist, not a universal aggregate ranking. Fix/version roster, order, difficulty, input, and scoring before ranking. Normalization not yet approved.
- ChatGPT leads specification/basic implementation; Freebuff for larger batches and preview; Codex independent audit/debug as available. Prioritize correctness, specification fidelity, evidence, and safety; no fabricated verification.
- No paid service, production release, or unauthorized merge. Preserve existing records and scoring rules.
- Owner explicitly requests save/load checkpoint after EVERY development session.

- Mandatory ten-round pre-merge audit for every PR, on the exact final SHA; FAIL/BLOCKED or absent evidence prevents merge. Independent final reviewer required. See docs/PRE_MERGE_AUDIT.md. No branch protection configured by this change.

## Current implementation
- Freebuff base contains 12 game modules: Reaction Time, Target Rush, Beat Accuracy, Visual Memory, Tap Speed, Choice Reaction, 4-Key Accuracy, Command Input, Start Reaction, Route Planning, Visual Search, Shape Matching.
- PR #1 includes the original nine changed files plus the new pre-merge audit policy. Original nine files: home game library, compact cards, grouped Explore, optional advanced filters/settings, direct play links, EN/JA strings, tests, specification.
- Existing game modules unchanged. No new games or playlist runtime yet.
- 12/96 implemented in code, not all independently verified; 84 remain. 0/9 playlist runtimes. No global ranking backend. No completed independent ten-round audit. Preliminary ten-scope assessment: 1 scoped PASS, 2 FAIL, 7 BLOCKED. No merge.
- Preview previously provided: https://axies-dr65vc-preview.freebuff.site/games/beat-accuracy/play (not verified to include PR #1).

## Verification as of save
- The saved implementation now includes the audit policy document; prior code errors remain unresolved. CI on this SHA failed typecheck twice and one run was cancelled. Exact diagnostics and ten-scope preliminary audit are recorded in docs/AUDIT_SLOT_002.md.
- The previous implementation SHA 5abe5a08eb28a269a7b2b9f9b51cea4986587391 failed both CI runs at npm run typecheck: https://github.com/AxsisAxsis0807/Axies/actions/runs/47623970145 and https://github.com/AxsisAxsis0807/Axies/actions/runs/47623991288.
- npm ci succeeded; lint, unit tests, build and Chromium E2E skipped. Exact compiler diagnostics retrieved: TS2769 for unsupported exact property in Testing Library ByRoleOptions, four locations in HomePage.test.tsx. iPhone Safari untested.
- Status: FAIL / development checkpoint, not release-ready.

## Next action
1. Fix four unsupported exact options in HomePage.test.tsx (not Playwright); rerun CI and review tests. Resolve scoring-bucket identity and misleading cross-bucket ranking found in audit; preserve historical records. Do not treat checkpoint as a passing release.
2. Verify home and direct-play flow on mobile, improve existing 12 game interactions.
3. Confirm full game catalog/specifications, then implement remaining games in tested batches.
4. Build nine category playlists with independent versioned scoring/rankings and no GENERAL playlist.
5. Independent audit and real-device testing before approval.

## Mandatory save/load procedure for future sessions
Before changes: list checkpoint/* branches; read newest checkpoint document; verify its exact saved implementation SHA, work branch HEAD and PR status; compare approved constraints and any newer owner instructions. Never overwrite newer work with a stale snapshot. If divergence occurs, investigate and preserve both.
After each development session: commit work to the active work branch (even if tests fail, clearly label the state); verify remote HEAD; check CI and actual results; create a new numbered checkpoint branch from the exact SHA; write a fresh DEVELOPMENT_CHECKPOINT.md recording approved specs, changes, verification evidence, failures, blockers, next actions, and restore coordinates. Verify saved branch and file. Never rewrite older checkpoint branches. No false PASS claims. Save failing work separately from approved releases. If restoring historical code, use a new recovery branch from saved implementation SHA; do not force-push or roll back main automatically.
Checkpointing is an in-session workflow, not a background automation.



















