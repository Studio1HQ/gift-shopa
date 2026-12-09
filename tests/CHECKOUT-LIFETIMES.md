# Distinct checkout lifetime regression

## Run

Use the checked-in package lock. Do not enable collection in application source.

```sh
npm ci
node --test tests/checkout-lifetimes-sdk.integration.test.mjs
node tests/checkout-lifetimes.mutations.mjs /var/tmp/gift-shopa-checkout-lifetimes
npm test
npm run lint
./node_modules/.bin/tsc --noEmit
```

Run the mutation command alone. It temporarily changes checkout and telemetry source.
Do not run another source reader, test process, or editor at the same time.
The command restores the original bytes in `finally`, verifies SHA-256 equality,
and reruns all four lifetime scenarios after both negative controls succeed.
An assertion failure, process error, or timeout returns a nonzero status.
A forced process kill cannot execute `finally`; inspect source before committing.

The optional argument selects the output directory. The command writes exact
NativeModules arguments, phase checkpoints, mutation outputs, source hashes,
lock integrity, and hashes of executed SDK JavaScript files.
The output contains synthetic form, product, and order-reference fixtures only.
No provider receives events.

## One shared process lifetime, two legitimate orders

Each scenario creates one VM, store, telemetry singleton, and SDK module cache.
Only the checkout hook host has two lifetimes.

1. Add the first product with the real store `addToCart` action.
2. Mount host 1. Edit its three TextInput callbacks. Complete order 1.
3. Keep the two recording bridge promises pending. Dispose host 1.
4. Add a different product with the same real store `addToCart` action.
5. Mount host 2. Check fresh form state. Edit its three TextInput callbacks.
6. Complete order 2. Dispose host 2 with all four bridge promises pending.
7. Settle bridge promises in reverse order after both disposals.

The enabled trace must equal:

```text
demo_checkout_attempted
demo_checkout_completed
demo_checkout_attempted
demo_checkout_completed
```

One enabled scenario resolves the pending promises. Another rejects them.
Both orders must clear the cart and navigate to order confirmation.
Mount, edit, cart actions, disposal, and delayed settlement add no submit events.
Disposed hosts must not render after store changes or promise settlement.
Both host objects must reference the exact same telemetry singleton.
The new host path never calls the legacy cart-seeding `render()` helper.

The disabled scenarios keep the committed literal `false`. One never loads the SDK.
The other starts the real SDK JavaScript once and still emits no checkout events.
The enabled scenarios change only that literal during in-memory compilation.
All nine positional custom-event arguments are checked. Exact attribute equality
excludes unexpected properties. Synthetic form values, product values, prices,
and generated order references must not appear in outgoing custom events.

## Deliberate negative controls

- Duplicate completion: insert a second completion call after checkout success.
  The suite must fail at the first order's exact event count. The recorded trace
  must contain attempted, completed, completed.
- Singleton-wide suppression: allow the tracker to emit only its first completion.
  Both orders still complete locally. The suite must fail the two-order trace.
  The recorded trace must contain attempted, completed, attempted.

The mutation runner checks the intended assertion and exact negative trace.
It does not count an arbitrary failing test as successful mutation detection.
It restores exact checkout and telemetry bytes between controls and at exit.
The store, cart utilities, package manifest, and package lock must also stay unchanged.

## Host provenance

This helper extends the stateful hook host from prior evidence artifact197314:

https://api.us1.vorflux.com/assets/artifacts/NTgzYWNkYmQtOGE4ZC01MzcwLTg0Y2EtOTQwYjFlNGU3OTFlOmY6MTg3NTMy.6nIQ3Qr_ATOM9GIr1I2d0SfpvE2MCSKeLpWjjyRRcaY.zip

- Prior ZIP SHA-256: `1e488ab037270b51c8651b49a90aae8239be87af7ebde26c3c42b73c575184ca`.
- Prior member: `analytics-hydration/fixture/tests/helpers/demo-sdk-harness.mjs`.
- Prior member SHA-256: `7d44ee3fb2a4a9cbcd74b20fa69c963f083d99ede72bede6308cf58f9b3aaffd`.
- The member hash matches the archive's `SHA256SUMS` file.
- Analytics base: `3e1f7ab7db12353c3550870c06138641b0d85d75`.
- Analytics PR: https://github.com/Studio1HQ/gift-shopa/pull/6

Only `loadCheckout`, the backwards-compatible legacy `render` wrapper, and the
stateful host structure carry forward. This regression adds host disposal guards
and pending recording-bridge promises. It does not copy the saved-cart experiment,
its storage implementation, or its source-tree selector.

## Evidence limits

This is a deterministic JavaScript hook host, not a React or native renderer.
`dispose()` removes a synthetic host subscription. It is not proof of native unmount.
The locked Measure SDK JavaScript runs against a recording `NativeModules` boundary.
Promise settlement is not delivery acknowledgement, ingestion, native-runtime,
or production proof. This test does not establish provider-side deduplication.
Collection stays disabled in source. No source behavior or cart semantics change.
No live events, activation, native handoff, hydration experiment, wishlist work,
CI changes, merge, or deployment belong to this regression.
