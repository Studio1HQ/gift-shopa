# Native checkout reproduction and release provenance

**Status: UNEXECUTED.** This document describes expected behavior from source, not a successful native run.
The documentation host lacks Java, an emulator, KVM, and a connected device. No native run is promised here.
No build, installation, checkout, crash reproduction, or monitoring delivery result accompanies this handoff.

## Scope and safety gate

- Use synthetic customer data on an authorized test device. Checkout does not process payments.
- Obtain the project owner's approval for the device, network access, and possible telemetry before execution.
- Review the actual native configuration before launch. `app.json` includes the Measure plugin and an Android ingest configuration.
- Automatic native Measure collection can occur independently of custom JavaScript instrumentation.
- A disabled custom adapter is not a zero-collection guarantee. This document does not authorize collection or change configuration.
- Do not send test events, enable instrumentation, or query the monitoring provider as part of this documentation task.
- Product images reference remote URLs. An offline run can differ; record network restrictions rather than bypassing the safety gate.

## Build prerequisite: not Expo Go

`package.json` specifies Expo `~58.1.0`, React Native `0.88.1`, and `@measuresh/react-native` `^0.6.0`.
The [Expo 58 reference](https://docs.expo.dev/versions/v58.0.0/sdk/third-party-overview.md)
limits Expo Go to its bundled native libraries. Measure requires a native build containing its native module.
Stock Expo Go and web checks cannot validate that module.

Follow the official [development-build guide](https://docs.expo.dev/develop/development-builds/introduction.md)
and [development-build usage guide](https://docs.expo.dev/develop/development-builds/use-development-builds.md).
Those guides describe a development build with `expo-dev-client`. This master snapshot does not declare that dependency or an `eas.json` profile.
Do not assume a preconfigured EAS development profile exists.

The following is a future operator procedure, not a command log:

1. Select the exact source commit. Record the full SHA, repository URL, lockfile hash, and working-tree status.
2. Use the committed npm lockfile with `npm ci --no-audit --no-fund`. Keep lifecycle scripts enabled for the existing `patch-package` patch.
3. Prepare a native toolchain and an authorized target. Android needs Java and Android SDK tools; iOS needs macOS and Xcode.
4. If a development client needs preparation, obtain separate approval for that preparation first.
5. In that separate checkout, follow Expo's `npx expo install expo-dev-client` setup and native generation guidance.
6. Record every preparation change, the resulting commit or patch, and the resulting lockfile hash. Do not label a modified build as clean master.
7. Build and install one target with `npx expo run:android --device` or `npx expo run:ios --device` after setup.
8. Keep the exact build command, tool versions, logs, artifact path, SHA-256, and installation record with the run evidence.
9. For later Metro sessions, use `npx expo start --dev-client` from the recorded checkout. Select the installed development client, not Expo Go.
10. Record the Metro source SHA and dirty state separately from the native shell's build SHA.

Expo local run commands can generate native directories and install an app. Do not run them on this documentation-only branch for validation.
Do not manually edit generated native directories. Native dependency or configuration changes require a rebuilt native shell.
A development client's Metro JavaScript can change without rebuilding the installed shell; its artifact hash alone does not identify that JavaScript.

## Source-derived route and control map

Paths below refer to repository files. Router group `(tabs)` does not appear in public route paths.

| Surface | Source and route | Controls and behavior |
| --- | --- | --- |
| Browse | `src/components/app-tabs.tsx`, `/` and `/discover` | Native tabs use `Home`, `Explore`, and `Cart`. Product cards expose `View <name>` and `Add <name> to cart`. |
| Product | `src/app/product/[id].tsx`, `/product/[id]` | `Add to bag` adds one unit; its label changes to `Added to bag ✓`. |
| Cart | `src/app/(tabs)/cart.tsx`, `/cart` | `Checkout · <total>` pushes `/checkout`. The empty cart shows `Your bag is feeling light` and `Explore gifts`. |
| Cart controls | `src/components/shop/cart-item.tsx`, `quantity-selector.tsx` | `Increase quantity`, `Decrease quantity`, and `Remove <name> from cart`. Decreasing the last unit removes the item. |
| Checkout | `src/app/checkout.tsx`, `/checkout` | Fields: `Full name`, `Email address`, `Delivery address`. Submit: `Place demo order · $<total>`. |
| Confirmation | `src/app/order-confirmation.tsx`, `/order-confirmation` | `Order confirmed`, `Reference GS-<six digits>`, and `Keep browsing`, which replaces the route with `/`. |
| State | `src/store/shop-store.ts`, `src/utils/cart.ts` | Zustand persists cart state through AsyncStorage under `gift-shopa-store`. `clearCart()` sets the cart to `[]`. |

## UNEXECUTED device checklist

Record actual results separately for each row. Expected results below are not observations.
Start with an empty test cart; remove existing items through the UI instead of deleting unrelated device data.

| ID | Operator action | Expected result from source |
| --- | --- | --- |
| N1 | Open `Cart` with no items. Tap `Explore gifts`. | Empty-cart text appears. Navigation opens `/discover` (native tab label `Explore`). |
| N2 | Open `Personalized Gift Box` (`personalized-gift-box`). Tap `Add to bag`. Open `Cart`. | One unit at $48.00; subtotal $48.00, delivery $5.95, total $53.95. |
| N3 | Tap `Increase quantity`, then `Decrease quantity`. | Quantity changes 1 → 2 → 1. Totals change $53.95 → $101.95 → $53.95. |
| N4 | Decrease the last unit. Re-add it, then use `Remove Personalized Gift Box from cart`. | Each action leaves the cart empty. Re-add one unit before continuing. |
| N5 | Tap `Checkout · $53.95`. Submit all fields empty. | Stay on `/checkout`; show `Please enter your name, email, and delivery address.` Cart stays intact. |
| N6 | Use spaces for name or address, with other fields valid. Submit each case. | The same validation message appears. Neither submission confirms an order. |
| N7 | Use `Native Test`, `invalid`, and `1 Test Lane`. Submit. | The same validation message appears because the email lacks `@`. |
| N8 | Replace email with `native-test@example.invalid`. Submit once. | `clearCart()` runs before route replacement. Confirmation displays `Order confirmed` and a generated `GS-` six-digit reference. |
| N9 | Tap `Keep browsing`, then open `Cart`. Close and relaunch the same installation, then reopen `Cart`. | Home opens first; the cart is empty and its count badge is hidden. Relaunch checks persisted cart clearing separately. |

Email validation only checks `includes("@")`; it does not validate a domain, mailbox, or delivery.
The confirmation says details were sent to an inbox, but checkout contains no mail-send operation.
The reference uses `Math.random()`; it is not a server order ID or proof of payment.
An error stays visible during field edits until a later action changes it; do not expect immediate error clearing.

### Empty or malformed checkout state

The checkout empty state says `Your bag is empty` with `Explore gifts`, which replaces the route with `/discover`.
An empty checkout has no order form or submit button. Use an authorized route launcher for `/checkout` if available.
Record this check as NOT RUN if the installed build has no suitable launcher; do not add source hooks for this procedure.

`getCartItems` rejects the entire cart for malformed items, invalid quantities, or a non-finite subtotal.
The submit handler also re-reads current cart state and rejects an empty or invalid cart before validating fields.
Its message is `Your bag is empty. Add a gift before checking out.`
These defensive branches need controlled state injection to exercise deterministically; ordinary checkout taps do not prove those branches.
Keep them separate from N1–N9. Existing mocked checks in `tests/checkout.test.mjs` are not native device evidence.

## Evidence template: one record per execution

Copy this template for a future run. Keep UNEXECUTED until a person actually runs the procedure.
Use PASS, FAIL, BLOCKED, or NOT RUN per check; attach observations rather than inferred success.
Redact credentials, personal data, device identifiers, and private URLs before sharing logs or recordings.

```text
Run ID: <unique ID>
Status: UNEXECUTED
Operator / authorization reference: <not yet supplied>
Safety gate / telemetry and network restrictions: <not yet approved>
Started / ended: <ISO 8601 timestamps with timezone, e.g. +01:00 WAT>
Repository: https://github.com/Studio1HQ/gift-shopa
Source commit (full SHA): <not yet selected>
Source dirty state / preparation commit or patch link: <unknown>
package-lock.json SHA-256 / resolved Expo, RN, Measure versions: <unknown>
Build job/log URL or local build record: <not built>
Build command / profile / variant / tool versions: <unknown>
Artifact filename / secure URL / SHA-256: <none>
Artifact metadata tool and captured output: <none>
Package ID or bundle ID / app version / build number: <not inspected>
Signing identity or certificate fingerprint (no private key): <not inspected>
Installed package metadata / install command, time, and target: <not installed>
Device model / OS version / physical, emulator, or simulator: <none>
Bundle mode: <Metro development | embedded release | OTA update; not selected>
Native shell commit / artifact hash: <unknown>
Loaded JS source commit / dirty state / Metro session, or embedded bundle hash: <unknown>
OTA update ID / runtime version / channel, if applicable: <unknown or not applicable>
N1–N9: <one result, actual observation, timestamp, screenshot/video/log link per ID>
Empty checkout / malformed state / submit-time state change: <NOT RUN; explain separately>
Crash or error: <exact symptom, step, timestamp, stack/log link; do not assume none>
Monitoring correlation: <NOT CHECKED; only authorized, independently verified IDs if available>
Artifact-to-install linkage / gaps: <unknown>
Conclusion: <limited to the exact device, shell, JS bundle, and checks observed>
```

For an existing artifact, `sha256sum /path/to/artifact` records its hash on Linux.
Use `shasum -a 256 /path/to/artifact` on macOS. Hash the final file after signing, not an earlier unsigned file.
Use `git rev-parse HEAD`, `git status --short`, and `sha256sum package-lock.json` to record checkout identity on Linux.
Keep artifact inspection output with the evidence; configuration defaults alone do not prove installed metadata.

## Separate development evidence from signed-release provenance

| Evidence class | What it can establish | What it cannot establish alone |
| --- | --- | --- |
| Development build + Metro | Observed behavior of one native shell with one recorded JavaScript checkout on one device. | Behavior of a signed release, embedded bundle, store installation, or another Metro session. |
| Signed release artifact | Hash, signature, package ID, version/build metadata, and build-to-source record for that file. | That the same file was installed or that checkout ran. |
| Installed release execution | Observed checklist plus installation, signing, and bundle evidence tied to the exact release artifact. | Other devices, builds, or monitoring ingestion without separate evidence. |

For a future authorized release check, obtain the existing signed artifact and its build record. Do not create or deploy a release under this handoff.
Inspect artifact metadata and signing identity with platform tools, then compare installed package metadata after installation.
Android operators can retain `apkanalyzer manifest application-id`, `version-name`, and `version-code` output, plus `apksigner verify --print-certs` output.
Use each command with the actual APK path. Retain `adb shell dumpsys package <package-id>` output for the installed version and installer context.
An AAB hash does not identify its installed split APKs. Record the AAB-to-split delivery record and hashes for the installed split set.
For iOS, retain the signed IPA's bundle identifier, short version, build number, and signing inspection evidence.
Simulator `.app` evidence is not physical-device signed-release evidence. Store re-signing or processing needs its own delivery linkage.
Record embedded JavaScript identity and prove the app does not use Metro for a release check.
If an OTA update changes the loaded code, record that update separately; do not attribute it only to the original artifact hash.
Mark any missing source-to-build, artifact-to-install, or bundle linkage as a provenance gap. Never substitute a configuration value for verified evidence.

At this source snapshot, `app.json` declares `com.anonymous.giftshopa` for both platforms and app version `1.0.0`.
It declares neither Android `versionCode` nor iOS `buildNumber`; inspect the actual artifact instead of assuming either value.
No native success, signed-release provenance, installed-artifact provenance, or telemetry delivery is claimed by this document.
