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

Current PR #1: FAIL/BLOCKED, prior TypeScript failure, no completed ten-round audit.
