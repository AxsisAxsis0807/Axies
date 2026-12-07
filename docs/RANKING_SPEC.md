# Ranking Specification

AXIES ranks **each game independently**. There is no overall account rank, no summed score and no cross-game ladder. A player can be Diamond in Reaction Time and Iron in Visual Memory; that is the product, not a gap.

## 1. Tiers

```
UNRANKED → IRON → BRONZE → SILVER → GOLD → PLATINUM → DIAMOND → MASTER → GRANDMASTER
```

Tiers are computed from the game's threshold table. A tier means "this score falls inside this provisional band", not "better than X% of players". There is no percentile or population claim because there is no server population.

## 2. Threshold model

```ts
interface RankThreshold {
  rank: Exclude<RankTier, 'UNRANKED'>;
  min: number; // higher-is-better: minimum qualifying score
               // lower-is-better: maximum qualifying score
}
```

`rankForScore` sorts thresholds from the highest tier down and returns the first qualifying tier:

- higher-is-better: `score >= min`
- lower-is-better: `score <= min`

No qualifying threshold → `UNRANKED`.

`rankProgress` exposes the current tier, next tier, 0–1 progress inside the band and the remaining amount in the game's unit. `bestRank` returns the best tier across a set of scores.

## 3. Provisional bands

All current bands are **provisional calibration values** (`rankProvisional: true`) chosen to be playable starting points, not empirical percentiles. They will be recalibrated when real data exists.

| Game | Direction | Iron | Bronze | Silver | Gold | Platinum | Diamond | Master | Grandmaster |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Reaction Time | lower (ms) | 400 | 325 | 285 | 255 | 230 | 210 | 195 | 180 |
| Target Rush | lower (ms) | 1900 | 1500 | 1250 | 1050 | 900 | 800 | 700 | 600 |
| Beat Accuracy | lower (ms) | 160 | 110 | 80 | 60 | 45 | 32 | 25 | 18 |
| Visual Memory (6 rounds, rules 1.4.0) | higher (pts) | 6 | 9 | 12 | 14 | 17 | 19 | 22 | 24 |
| Visual Memory (10 rounds, rules 1.4.0) | higher (pts) | 11 | 18 | 24 | 29 | 34 | 40 | 45 | 50 |
| Tap Speed | higher (TPS) | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
| Choice Reaction | higher (cpm) | 9 | 13 | 17 | 21 | 26 | 32 | 38 | 45 |
| 4-Key Accuracy | higher (%) | 45 | 60 | 70 | 78 | 85 | 90 | 94 | 97 |
| Command Input | higher (cpm) | 5 | 8 | 11 | 14 | 17 | 21 | 25 | 30 |
| Start Reaction | lower (ms) | 400 | 325 | 285 | 255 | 230 | 210 | 195 | 180 |
| Route Planning | higher (cpm) | 6 | 10 | 14 | 18 | 22 | 27 | 33 | 40 |
| Visual Search | higher (cpm) | 8 | 12 | 17 | 22 | 28 | 35 | 42 | 50 |
| Shape Matching | higher (cpm) | 7 | 11 | 16 | 21 | 26 | 32 | 38 | 45 |

## 4. Ranking buckets

Leaderboards and personal-best comparisons are per **bucket**, keyed by:

```
gameId | inputMethod | difficulty | durationSec | rulesVersion | canonical settings
```

Why each dimension exists:

- **input method** — touch, mouse, keyboard and gamepad have different latencies and ergonomics; mixing them would compare hardware, not skill.
- **difficulty** — a game's rules may expose difficulty variants; scores from different difficulties are not equivalent.
- **duration** — a 20-second tap test and a 5-second tap test measure different things.
- **rules version** — when scoring rules change, old and new scores must not be merged.

`deviceClass` (mobile/tablet/desktop) is recorded for analysis and display but is **not** a bucket dimension in this build. Browser/display latency still differs by device; scores are only meaningfully comparable within the same setup.

Time period (`daily`, `weekly`, `monthly`, `all`) is a **view filter**, not part of the stored bucket. Personal bests are lifetime within a bucket unless a period filter is applied in the leaderboard view.

## 5. Local leaderboard

The Leaderboards page:

1. filters records by game, input, difficulty, duration, rules version and period;
2. groups the remaining records by `input|difficulty|duration|rulesVersion|canonical settings`;
3. keeps the best record per group;
4. orders independent buckets by their keys rather than comparing scores across buckets.

Because there is one local user, the local table shows at most one row per bucket (the user's best). It is a bucket explorer and personal-best view, not a populated competitive ladder.

The **World** scope is intentionally empty and states that online rankings are not implemented. No placeholder players, fabricated scores or simulated population are shown.

## 6. Display rules

- Always show the unit and, where relevant, "lower is better".
- Rank displays are accompanied by the provisional note wherever a user could infer a global percentile (game detail, result panel).
- Best rank per game appears on Profile; there is no aggregate rank.
- "Unranked" means "no qualifying run", not "bad".
- The result panel shows the bucket-aware personal best and delta, not a global comparison.

## 7. Future online rankings

An online ladder is a product and integrity project, not a UI toggle. Before it can exist:

1. Server-side run attestation (signed session, timing nonces, plausibility bounds) so scores are not client-authored.
2. Explicit bucket identity in the API (`game`, `input`, `difficulty`, `duration`, `rulesVersion`, `region`, `season`).
3. Season/period snapshots with immutable results.
4. Anti-cheat review, rate limits and abuse handling.
5. Privacy and consent for publishing a profile and region.
6. Calibration from real distributions before calling any band a percentile.

Until then, `rankingSupported` and `rankProvisional` remain honest flags and the UI must not imply a live global ladder.

## 8. Calibration policy

When data becomes available:

- Keep the tier count and names stable; change thresholds, not the ladder shape.
- Publish changes with a rules/season note; never silently rewrite historical ranks.
- Prefer percentile-derived bands only when the sample is large, representative and per bucket.
- Keep device/input separation; a single cross-device ladder is a hardware ranking.

## 9. Bucket correction (rules 1.1.0)
Canonical sorted settings entries are now part of bucket identity. Exact duration only. Local rows represent independent personal-best buckets; no ordinal comparison between buckets. Mixed inputs are recorded separately. Old records keep original values and rules; no reconstructed settings or input. Historical records are not assigned a current-rules tier in the local table. Full profile/statistics historical handling still requires verification.

## 10. Personal summary conditions
Profile shows independent current-version personal bests by bucket, with exact conditions. Compact game summaries show the best of the latest played current-version bucket, never the numerical optimum across conditions. Statistics uses the explicitly selected bucket and localized conditions. Historical records remain in history. Provisional threshold calibration across setting variants remains unverified.

## 11. Condition-aware memory rank
Use the record's exact settings and rules version to calculate its current tier. The 1.4.0 thresholds above are proportional to the available correct cells and require perfect recall for Grandmaster. Historical rules stay separate and do not receive a current tier. All other rank thresholds remain provisional and unchanged.
