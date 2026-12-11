# gift-shopa instrumentation coverage inventory

Assessment date: 4 December 2026 (WAT, UTC+01:00).
Scope: provisional. The owner has not confirmed company KPIs or the priority journey.
This inventory assesses instrumentation, not the separate product metrics baseline.

## Decision

The highest-priority verified gap is semantic attribution of **demo checkout submission and its outcome**.
Current source can reject a cart, reject delivery fields, or complete a local demo order without an explicit analytics event.
This gap prevents separation of validation friction from local completion or abandonment.
Priority follows journey position and decision value, not measured lost revenue or affected-user volume.
All inspected product steps lack semantic events; this ranking is provisional, not a proven company-wide maximum.

This draft adds dormant hooks for attempts, validation rejections, and local completions.
`DEMO_CHECKOUT_COLLECTION_ENABLED` stays `false` in source.
No runtime environment variable activates collection.
A later reviewed change must establish collection policy, consent, SDK readiness, and internal/test traffic separation before activation.
Existing automatic Measure collection remains unchanged.
**Implemented but disabled does not mean verified analytics coverage.**

## Repository and application mapping

- Discovered URL: https://github.com/oriohac/gift-shopa
- GitHub canonical URL: https://github.com/Studio1HQ/gift-shopa
- Inspected base: `d41eb23a52e8937ed5ac2c413019e9fb05bec33e`, branch `master`.
- `git ls-remote origin HEAD` matched the local base before changes.
- Measure app: `1cf83e66-4041-4fa0-8111-37d216a7ffac`, gift-shopa, Android.
- Measure team: `39f84215-954b-4c5f-9eea-d8ba85520d04`.
- Measure package and `app.json` both identify `com.anonymous.giftshopa`.
- README describes a demonstration shopping and crash-investigation application.
- Package/name alignment supports repository relevance. It does not prove the exact commit installed on any device.

## Feature-to-metric inventory

Status definitions: **Observed technical** means automatic runtime telemetry exists.
**Verified source gap** means the inspected implementation lacks an explicit semantic event.
**Dormant** means this draft adds code but does not collect or verify ingestion.
**Not supported** means the source does not implement the claimed business outcome.

| Feature or journey step | Decision and proposed metric | Source evidence at base | Existing coverage | Draft coverage / priority |
| --- | --- | --- | --- | --- |
| Launch and native navigation | Technical reach; not product activation | `src/app/(tabs)/_layout.tsx:7-17` initializes Measure | Observed technical: MainActivity, native fragments, gestures | Unchanged; named product routes still absent |
| Browse and category discovery | Category discovery adoption among browsing sessions | `src/app/(tabs)/index.tsx:26-45` | Verified source gap: no explicit browse/category event | Not added; P2 |
| Search and filter | Search use and result availability among discovery visits | `src/app/(tabs)/discover.tsx:14-25,39-53,72-77` | Verified source gap: local query/filter state only | Not added; P2; do not collect raw query text |
| Product detail | Detail reach among browsing sessions | `src/components/shop/product-card.tsx:27`, `src/app/product/[id].tsx` | Verified source gap: route navigation only | Not added; P2 |
| Add gift to cart | Add-to-cart reach among product viewers | `src/store/shop-store.ts:23-36`; card and detail entry points | Verified source gap: persisted state mutation only | Not added; P1 follow-up |
| Wishlist save/remove | Wishlist adoption among product viewers | `src/store/shop-store.ts:51-56` | Verified source gap: persisted ID changes only | Not added; P2 |
| Cart edits and review | Cart review and edit rates among non-empty carts | `src/app/(tabs)/cart.tsx:12-47`; store `37-50` | Verified source gap; a native Cart tab gesture exists in sampled session | Not added; P1 follow-up; tab tap is not cart review |
| Cart to checkout | Checkout entry among non-empty cart visits | `src/app/(tabs)/cart.tsx:45-47` | Verified source gap: router push only | Not added; P1 follow-up; attempt event is not entry |
| Demo submit attempt | Count of enabled demo submit-handler invocations | `src/app/checkout.tsx:28-43` | Verified source gap | Dormant `demo_checkout_attempted`; P1 |
| Demo validation rejection | Rejections / attempts in the same eligible cohort and window | Checkout `29-39` | Verified source gap: error state only | Dormant `demo_checkout_rejected` with bounded reason; P1 |
| Local demo completion | Local completions / attempts in the same eligible cohort and window | Checkout `41-43` clears cart and routes | Verified source gap | Dormant `demo_checkout_completed`; P1 |
| Confirmation screen | Confirmation views / successful local transitions | `src/app/order-confirmation.tsx:7-23` | Verified source gap: no explicit view event | Not added; route return is not proof of rendered confirmation |
| Real payment, purchase and revenue | Server-confirmed paid orders and monetary revenue | Checkout `107-111` explicitly says demo; no payment service in handler | Not supported by inspected source | Never emit `purchase` or revenue from this flow |
| Account activation and cross-device retention | Authenticated adoption and repeat use | Profile demo text; local persisted shop store | No verified authentication/identity contract | Not added; metric definition and identity design required |

## Evidence ledger

### E1 — Current source, independent of analytics volume

Search covered `src`, tests, package configuration, and local Android app source.
The only Measure API call in application source at base is `Measure.init({ config })`.
No PostHog dependency/import or semantic tracking wrapper appeared in those paths.
Checkout's entire submission handler contains local validation, reference creation, cart clearing, and route replacement.
These code facts establish the source gap. Empty analytics results only corroborate it.

Source links pinned to the inspected base:

- Checkout: https://github.com/Studio1HQ/gift-shopa/blob/d41eb23a52e8937ed5ac2c413019e9fb05bec33e/src/app/checkout.tsx#L28-L43
- Cart navigation: https://github.com/Studio1HQ/gift-shopa/blob/d41eb23a52e8937ed5ac2c413019e9fb05bec33e/src/app/%28tabs%29/cart.tsx#L45-L47
- Measure initialization: https://github.com/Studio1HQ/gift-shopa/blob/d41eb23a52e8937ed5ac2c413019e9fb05bec33e/src/app/%28tabs%29/_layout.tsx#L7-L17
- Store mutations: https://github.com/Studio1HQ/gift-shopa/blob/d41eb23a52e8937ed5ac2c413019e9fb05bec33e/src/store/shop-store.ts#L23-L57
- Demo boundary: https://github.com/Studio1HQ/gift-shopa/blob/d41eb23a52e8937ed5ac2c413019e9fb05bec33e/src/app/checkout.tsx#L105-L111

### E2 — Measure catalog and journey

Tools: `list_apps`, `get_funnel_event_names`, `get_funnels`, `get_journey`.
App/team/package matched the requested identifiers.
The custom event catalog returned `event_names: []`, `truncated: false` for its fixed last-30-day window.
The funnel list returned `[]`. A missing funnel does not prove missing instrumentation.

Explicit journey query window: 4 November 2026, 09:33 WAT through 4 December 2026, 09:33 WAT.
API parameters: `from=2026-11-04T08:33:00Z`, `to=2026-12-04T08:33:00Z`, `max_links=40`, no filters.
Returned nodes: `com.anonymous.giftshopa.MainActivity`, `com.swmansion.rnscreens.ScreenStackFragment`,
`com.swmansion.rnscreens.gamma.tabs.screen.TabsScreenFragment`, and `fatal`.
`sample_percent=100`; each node reported one installation.
No returned node named cart, checkout, or confirmation.
This is not evidence of one paying customer, real conversion, or company-wide usage.

### E3 — Session detail and identity limitations

A bounded latest-session lookup returned version `1.0.0`, build `1`.
The inspected session detail showed a non-physical Android emulator and a Metro bundle request with `dev=true`.
Visible events included automatic lifecycle, performance, network, and tab gestures, including Cart.
The full session response exceeded the tool output limit. No claim of exhaustive session-event absence uses that response.
The list response supplied zero/default identity fields where the detail supplied an installation ID.
Do not use list-response placeholder installation IDs as a user denominator.
No customer identifiers, IP addresses, replay URLs, or form content appear in this inventory.

### E4 — Collection policy and access

`get_filter_keys(entity=sessions)` returned no Custom key group and `custom_keys_truncated=false`.
Source searches found no consent or internal/test environment classification convention in inspected application/configuration paths.
This does not establish company policy outside the repository or the absence of provider-side filters.
PostHog access remains unverified: credential discovery found no matching connection; no authenticated PostHog request ran.
Measure's general `ask_question` tool returned a team agent usage limit. Dedicated read tools still supplied E2/E3/E4.
Additional raw-data aggregation and event-property retention checks remain unverified.

## Dormant event contract

| Event | Exact trigger | Allowed extra attribute |
| --- | --- | --- |
| `demo_checkout_attempted` | Submit handler invocation, before validation | None |
| `demo_checkout_rejected` | Current cart invalid/empty, or delivery-field validation fails | `reason`: `empty_or_invalid_cart` or `invalid_delivery_fields` |
| `demo_checkout_completed` | Valid local submission after cart clearing and router replacement return | None |

Every event carries only `schema_version=1`, `checkout_mode=demo`, and `traffic_classification=unclassified`, plus the bounded rejection reason when applicable.
No event carries name, email, address, form text, order reference, product data, cart value, currency, or user ID.
The SDK can attach its own automatic session/device context. Activation therefore still needs collection-policy review.
The adapter lazy-loads Measure only if collection is enabled and isolates synchronous and asynchronous delivery failures.
Completion means local handler success, not payment, fulfillment, email delivery, or a rendered confirmation screen.
Repeated submit calls after cart clearing cannot emit another completion under the current handler guard.
The draft does not promise delivery ordering, cross-session deduplication, or persistent event IDs.

## Metric contract and activation acceptance

Proposed reporting window: the last complete WAT calendar day, with an explicit eligible traffic cohort.
These metrics count handler attempts, not unique people. They are not a product adoption or retention baseline.
Rejection rate = rejection events / attempt events. Local completion rate = completion events / attempt events.
Missing outcomes must remain unknown; do not label every unmatched attempt as abandonment.
Do not publish either rate until ingestion, ordering, cohort exclusions, and duplicate behavior pass validation.
Cross-step user funnels need named entry events, stable identity rules, and a conversion window agreed by the metrics owner.

1. Confirm demo checkout as the first priority and retain the demo-only names.
2. Confirm permitted collection, consent behavior, retention, and SDK automatic context.
3. Establish explicit test/internal/environment classification and matching report exclusions.
4. Define SDK initialization readiness and event delivery/ordering expectations.
5. Validate a controlled non-production session for valid submission and both rejection paths.
6. Confirm payload allowlists, one completion after repeated taps, and SDK failure isolation.
7. Verify actual ingestion, identities, duplicates, and traffic exclusions before changing coverage status.
8. Map the tested build to its source commit before any deployment or production claim.

No deployment, analytics dashboard mutation, or live event injection forms part of this draft.

## Draft validation state

Draft PR: https://github.com/Studio1HQ/gift-shopa/pull/2
Main-run verification passed: 34 tests, Expo lint, TypeScript, and Android JavaScript bundle export.
Enabled-path tests use mocks; no ingestion check ran.
Independent code review found no blockers for the disabled draft and assessed risk at 2/10.
Independent testing and simplification failed before execution because the configured Codex weekly usage threshold stopped requests.
The PR remains a draft. New collection remains disabled. Analytics coverage remains incomplete.
