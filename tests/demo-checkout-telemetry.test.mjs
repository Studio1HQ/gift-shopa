import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

function loadTracker() {
  const source = readFileSync(new URL("../src/utils/demo-checkout-telemetry.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  });
  const exports = {};
  const sdkLoads = [];
  vm.runInNewContext(outputText, {
    exports,
    require: (name) => {
      sdkLoads.push(name);
      return { Measure: { trackEvent: async () => {} } };
    },
  });
  return { ...exports, sdkLoads };
}

test("application collection is off and does not load the native SDK", async () => {
  const { DEMO_CHECKOUT_COLLECTION_ENABLED, demoCheckoutTelemetry, sdkLoads } = loadTracker();
  assert.equal(DEMO_CHECKOUT_COLLECTION_ENABLED, false);
  demoCheckoutTelemetry.attempted();
  demoCheckoutTelemetry.rejected("invalid_delivery_fields");
  demoCheckoutTelemetry.completed();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(sdkLoads, []);
});

test("disabled tracker sends nothing", () => {
  const { createDemoCheckoutTracker } = loadTracker();
  let sends = 0;
  const tracker = createDemoCheckoutTracker({ enabled: false, send: () => { sends += 1; } });
  tracker.attempted();
  tracker.rejected("empty_or_invalid_cart");
  tracker.completed();
  assert.equal(sends, 0);
});

test("enabled mock emits only the documented demo payload", () => {
  const { createDemoCheckoutTracker } = loadTracker();
  const events = [];
  const tracker = createDemoCheckoutTracker({ enabled: true, send: (event) => events.push(JSON.parse(JSON.stringify(event))) });
  tracker.attempted();
  tracker.rejected("empty_or_invalid_cart");
  tracker.rejected("invalid_delivery_fields");
  tracker.completed();
  assert.deepEqual(events, [
    { name: "demo_checkout_attempted", attributes: { schema_version: 1, checkout_mode: "demo", traffic_classification: "unclassified" } },
    { name: "demo_checkout_rejected", attributes: { schema_version: 1, checkout_mode: "demo", traffic_classification: "unclassified", reason: "empty_or_invalid_cart" } },
    { name: "demo_checkout_rejected", attributes: { schema_version: 1, checkout_mode: "demo", traffic_classification: "unclassified", reason: "invalid_delivery_fields" } },
    { name: "demo_checkout_completed", attributes: { schema_version: 1, checkout_mode: "demo", traffic_classification: "unclassified" } },
  ]);
});

for (const [name, send] of [
  ["synchronous failure", () => { throw new Error("SDK unavailable"); }],
  ["asynchronous failure", () => Promise.reject(new Error("SDK not initialized"))],
]) {
  test(`tracker isolates ${name}`, async () => {
    const { createDemoCheckoutTracker } = loadTracker();
    const tracker = createDemoCheckoutTracker({ enabled: true, send });
    assert.doesNotThrow(() => { tracker.attempted(); tracker.rejected("invalid_delivery_fields"); tracker.completed(); });
    await new Promise((resolve) => setImmediate(resolve));
  });
}
