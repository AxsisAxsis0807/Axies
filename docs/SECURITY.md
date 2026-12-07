# Security and Privacy

AXIES is a static client-side app with no backend, accounts, cookies for tracking or third-party scripts. The main risks are untrusted imported data, local storage integrity and supply-chain/deployment configuration.

## 1. Data handling

- All user data (profile name, avatar glyph, settings, favorites, score records) is stored in `localStorage` under a single versioned key.
- Nothing is transmitted. There is no analytics, telemetry, error reporting or ad request in this build.
- Data is per-browser and per-origin. Clearing site data deletes it; export produces a JSON file the user controls.
- Import replaces local state after validation and keeps the previous state in a backup slot for one-step restore.
- `sessionMs`, device class and input method are stored for context. They are not sent anywhere.

## 2. Untrusted input

All persisted/imported data passes `migrateState` → `sanitizeState`:

- Objects only; arrays and primitives fall back to defaults.
- Records: finite numeric score/timestamp, bounded string lengths, id/slug charset checks, enum checks for input/device/difficulty, clamped duration/session time, metric label keys must exist in the English catalog, metrics and records capped.
- Settings: enums validated, volume clamped 0–1, keybinds must be four unique `Key[A-Z]` codes, per-game settings limited to 100 games × 30 keys with charset/length checks.
- Favorites: strings matching the id charset, de-duplicated, capped.
- State records are sorted and capped at `MAX_RECORDS = 2000`.

Rejected values are dropped, not coerced into surprising types. A corrupt or newer schema never crashes the app.

## 3. Rendering safety

- No `dangerouslySetInnerHTML`, `innerHTML`, `eval` or dynamic script injection.
- All user text is rendered as React text nodes.
- Result share cards draw text on Canvas; no remote images or user HTML.
- External links use `rel="noreferrer noopener"` and `target="_blank"`.
- Translation strings are static assets, not user input.

## 4. Local storage failure handling

- Reads/writes are wrapped; quota/security errors fall back to in-memory state and set `storageOk = false`.
- The result screen tells the user when a run could not be saved.
- Import is atomic from the user's perspective: invalid JSON leaves existing data unchanged.
- No secrets, tokens or credentials are ever written to storage.

## 5. Browser surface

- No service worker, no `postMessage` listeners, no cross-origin iframes.
- Clipboard use is limited to an explicit "Share result" action; failure is handled.
- `navigator.share` is used when available, behind a user action.
- Fullscreen is not required; the app avoids pointer lock and raw keyboard capture.

## 6. Supply chain

- Runtime dependencies are limited to React, React DOM, React Router and Lucide.
- `package-lock.json` is committed; CI uses `npm ci`.
- No postinstall scripts are relied on. Review new dependencies for install scripts, network calls and license.
- Keep Node and GitHub Actions versions current; pin actions to major versions and review before upgrading.
- Do not add a package that phones home at runtime without an explicit privacy decision.

## 7. Deployment headers

Configure at the host (not in client code):

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data:;
  font-src 'self';
  connect-src 'self';
  object-src 'none';
  base-uri 'self';
  frame-ancestors 'none';
  form-action 'self';
Referrer-Policy: strict-origin-when-cross-origin
X-Content-Type-Options: nosniff
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
```

`style-src 'unsafe-inline'` is currently needed for React inline styles and Tailwind's generated runtime styles; revisit with a nonce/hash if the host supports it. When an ad vendor is added, extend `script-src`/`connect-src`/`frame-src` for its exact domains and document why. Never add `unsafe-eval`.

HTTPS is required in production (Web Audio, clipboard and share APIs assume a secure context).

## 8. Privacy copy

- Footer: results are stored on this device; no account or tracking.
- Profile: guest mode, local-only note, export/import.
- Help/About: methodology and limits; no claim of verified competitive integrity.
- If ads or analytics are added, update these pages **before** enabling the feature and collect consent where required.

## 9. Integrity limits

Local records can be edited by the user (browser devtools). Validation prevents malformed data from breaking the UI; it does not make scores trustworthy for competition. Global rankings require server-side attestation (see `RANKING_SPEC.md`). The UI must not imply otherwise.

## 10. Reporting

There is no security contact configured yet. Before public launch, add a `security.txt` or a monitored address to `SECURITY.md` and the About page. Do not publish a personal email without consent.

## Security triage hardening
CI declares read-only contents permission, disables checkout credential persistence, and pins checkout/setup-node/upload-artifact to commits observed in CI #97. Full and production-only dependency audits are separate reports. These changes do not by themselves remediate a vulnerable dependency. Current ranking comparisons exclude incompatible units/directions, negative/non-finite scores, impossible percentages and current-rule CPM values above 500. Historical records remain stored and exportable; browser-local scores are not authenticated.

Blocked or malformed import journals are now detected without writes, exported as exact original bytes, and explicitly archived under axies.state.import.recovery.raw before removing only the pending journal. Existing primary and backup are not replaced; quota failure and stale or conflicting archives block recovery. Unsaved session edits are discarded on explicit recovery/reload. The archive is removed only by explicit delete-all. This is not cross-tab atomicity; full concurrency protection and browser download completion remain unverified.

Cooperative app writes now request the same exclusive Web Lock, including optimistic settings persistence, profile, score saves, import, restore, journal recovery and deletion. The expected-raw check is retained inside the lock. Lock acquisition failure does not retry unlocked; older browsers without Web Locks use an exclusive IndexedDB readwrite transaction. If neither coordination method is available, writes fail closed while existing data remains readable/exportable. The IndexedDB database contains only an empty coordination store, not user records. No protection against arbitrary scripts or previous app versions on the same origin is claimed. Test coverage and real-device support must be verified.

CI now includes a conservative credential-pattern scan of unique blobs reachable from fetched Git history; it emits blob/commit identifiers, not matching values, and fails if a large blob is skipped. It is not a comprehensive secret detector. Browser network regression checks block and report unexpected external origins during ad-disabled route navigation. Import canonicalization rejects excessive nesting and UTF-8 payloads above the existing byte limit. Actual public hosting headers, long-running resource use, and vulnerability reporting settings remain independent release checks.

Built HTML includes a build-only CSP meta fallback and referrer policy. The fallback permits only same-origin scripts/connections, same-origin CSS with existing inline styles, local/data/blob images, and no frames or plugins. The browser test verifies inline script blocking on the actual built app. A meta CSP does not supply frame-ancestors, HSTS, X-Content-Type-Options, or Permissions-Policy; Freebuff host headers, HTTPS, and compatibility with the final host remain release gates. No ads or vendor exceptions added.

The IndexedDB fallback is used only when the Web Locks API is absent, never after a failed Web Lock request. This protects cooperating tabs using the same coordination mechanism. Mixed app versions, inconsistent APIs across same-origin contexts, and real-device support remain explicit verification boundaries.

Current-rule comparisons now require catalog-matching slug, difficulty, allowed input, complete valid settings and duration, plus mathematically derived memory and beat ceilings. Incompatible records remain in raw history/export; statistics excludes them from comparisons. Future timestamps do not qualify for bounded time filters. No new score formula or rank threshold is introduced, and historical data is not rewritten. This remains local integrity validation, not anti-cheat attestation.

Explicit favorite additions/removals and preference reset now acknowledge success only after a coordinated, read-back-verified write. Failed operations retain the prior displayed state and report storage failure. Ordinary continuously edited preferences remain session-usable when a durable write fails; the settings storage warning distinguishes this case. The storage lock and expected raw comparison remain the shared write boundary.

Language switching now waits for a coordinated durable write before activating the new locale. On failure, the existing session-only preference behavior is retained with a storage error notice. The selector is disabled while a change is pending; this prevents reload-after-visible-success races on successful writes. A reload before the write completes is not promised to preserve the new selection.
