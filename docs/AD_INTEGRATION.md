# Ad Integration

Advertising is **future infrastructure**. This build reserves slots and documents the contract; it does not load an ad network, make ad requests or serve ads.

## 1. Non-negotiable rule

**No advertising during measurement.**

- The play route (`/games/:slug/play`) does not render `AdSlot`, the app shell, or any vendor container.
- No ad script may be initialized, refreshed or measured while a run is in `countdown` or `playing`.
- An ad must never overlay the arena, steal focus, move layout or emit sound during a run.
- Measurement integrity outranks monetization. If a vendor cannot respect this, it cannot ship.

## 2. Reserved slots

`src/features/advertisements/AdSlot.tsx` exposes:

```ts
type AdSlotName = 'home' | 'explore' | 'result' | 'leaderboards';
```

- Each slot is an `<aside>` with `data-ad-slot="<name>"`, an accessible label and a reserved `min-h-[90px]`.
- The reserved height prevents layout shift when a real ad mounts.
- In production the component renders nothing unless `SITE.adsEnabled` is true; in development it renders the labelled placeholder so layout can be reviewed.
- Placements are below primary content on Home/Explore, on the result screen *after* the result is saved, and on the local leaderboard — never on the ready/countdown/play screen.

## 3. Integration steps (future)

1. Choose a vendor and confirm its policy on gaming/measurement contexts, consent and data processing.
2. Add the site configuration: vendor id, slot ids, consent requirements, kill switch.
3. Extend `SITE` (`src/config/site.ts`) with `adsEnabled` and vendor identifiers sourced from build-time env vars. Do not hard-code publisher secrets in client code.
4. In `AdSlot`, initialize the vendor **after** first paint and only when the slot is visible (IntersectionObserver), with a hard timeout and a failure fallback that leaves the reserved space empty.
5. Map slot names to vendor slot ids in one adapter module; do not scatter vendor calls across pages.
6. Add consent handling before any personalized request; non-consented users get contextual or no ads.
7. Add CSP and privacy disclosures for the vendor domains before enabling.
8. Test with an ad blocker, slow network, blocked vendor domain and reduced motion. The app must remain fully playable.
9. Keep a global kill switch that restores the current no-ad build without a code deploy path that can fail.

## 4. AdMax

Ninja AdMax is a candidate for a future Japanese-market integration. It is **not integrated** here. Treat its SDK like any other vendor: same placement rules, same no-ads-during-measurement constraint, same consent/CSP review, same kill switch. Do not add its script, ids or endpoints until that review is complete.

## 5. Implementation contract

```tsx
// Conceptual adapter — not present in this build.
type AdAdapter = {
  mount(slot: AdSlotName, element: HTMLElement): Promise<void>;
  refresh?(slot: AdSlotName): void;
  destroy(): void;
};
```

Requirements for the adapter:

- Idempotent mount; cleanup on route change and unmount.
- Never mount inside the play route.
- No global key/pointer listeners; no interstitials; no auto-redirects.
- No layout mutation outside the reserved container.
- Fail silently to the reserved empty space; never block app render.
- Respect `prefers-reduced-motion` for any creative animation the vendor allows us to control.

## 6. Privacy and compliance

- Ads must not use health, sexual, political, religious or other sensitive targeting categories.
- No behavioral targeting of minors; document age policy before enabling.
- If personalization is enabled, consent must be collected before any vendor script that can set identifiers loads.
- Update `SECURITY.md` and the in-app privacy copy (Help/About) with vendor names, purposes and retention before launch.
- Provide a way to report a bad creative; game-adjacent ads must meet brand safety rules.

## 7. Testing checklist

- [ ] No network request to a vendor when `adsEnabled` is false.
- [ ] Play route has zero ad containers and zero vendor scripts.
- [ ] Slot reserves 90 px and does not shift content when filled.
- [ ] Blocker / offline / vendor 500 leaves the app usable.
- [ ] No console errors or unhandled rejections from the adapter.
- [ ] Consent denied → no personalized request.
- [ ] Mobile 320 px layout intact with the slot present.
- [ ] Kill switch removes slots without a reload loop.
