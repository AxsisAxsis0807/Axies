# Axies mandatory pre-merge audit

Owner decision: 2026-12-06 JST. Every PR requires ten audit rounds before merging. This is a process gate, not an assertion that GitHub branch protection is configured.

| Round | Scope |
| --- | --- |
| 1 | Approved specifications and invariants |
| 2 | Code quality, type safety, lint |
| 3 | Functional behavior and game logic |
| 4 | Regression and data compatibility |
| 5 | UI/UX, accessibility, responsive layout |
| 6 | Input precision, scoring integrity, ranking fairness |
| 7 | Performance, resource cleanup, memory |
| 8 | Security, privacy, data protection |
| 9 | Failure modes, recovery, browser and real-device compatibility |
| 10 | Independent final audit by a separate reviewer (Codex where available) |

For every round record exact head SHA, scope, commands/tests, actual evidence, findings, and PASS/FAIL/BLOCKED. Explicitly justify any genuinely inapplicable checks; missing required evidence is BLOCKED, not PASS. Never count repeated identical test runs as distinct audits or fabricate execution. CI success alone is insufficient. Resolve findings, then revalidate all ten rounds on the exact final SHA; any new commit invalidates earlier final approval. Preserve existing scores and settings, category and playlist rules, and the approved no-paid-services constraint. Check remote head, current base, CI, and review state before merge; stale evidence, failing tests, required missing device tests, or unresolved findings prevent merge. Owner authorization is still required. Save a numbered checkpoint after each development session, including failures and remaining work. No automatic merge or deployment.

Current PR #1 remains Draft and NO-GO. See the numbered PR checkpoint comments for exact-head CI evidence and open findings. CI #127 (7172e45a7e6e0dc521a8b076c8ae3bfca33d77f1) passed all seven jobs; later changes must be revalidated independently. Automated success is not a substitute for hardware, hosting or independent-review evidence.

## Final reviewer handoff
Review the exact current PR head, not a cached branch or an earlier CI run. Record the ten distinct scopes above with reproducible commands, test evidence and issues by severity. Verify every current scoring rule against the playable runtime, especially reaction timing bounds, CPM charged time, rhythm penalties, and condition-specific memory thresholds. Do not silently migrate historical records or label provisional ranks as population percentiles. Exercise stale tabs, quota/lock failure, import/backup/journal recovery, full history and UI notices against raw stored bytes. Browser emulation is not an iPhone 16e hardware test. Long-duration memory/frame pacing, final host HTTP headers and a monitored security reporting contact are open release evidence. The 12-game local MVP is not the full 96-game roadmap, official playlist runtime or world-ranking backend. Keep Draft and do not deploy or merge without owner authorization.
