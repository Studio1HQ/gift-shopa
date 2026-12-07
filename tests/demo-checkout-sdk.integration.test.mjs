import assert from "node:assert/strict";
import test from "node:test";
import { canaries, createHarness, placeOrder, product, settle, validFields } from "./helpers/demo-sdk-harness.mjs";

const baseAttributes = { schema_version: 1, checkout_mode: "demo", traffic_classification: "unclassified" };
const expected = (name, reason) => ({
  name: `demo_checkout_${name}`,
  attributes: { ...baseAttributes, ...(reason ? { reason } : {}) },
});

// Assert the actual positional native-call arguments, not a fabricated envelope.
function assertOutgoing(harness, events) {
  assert.equal(harness.bridgeCalls.length, events.length, "Exact custom-event count");
  harness.bridgeCalls.forEach((args, index) => {
    const event = events[index];
    assert.equal(args.length, 9);
    assert.deepEqual(args[0], { name: event.name });
    assert.equal(args[1], "custom");
    assert.ok(Number.isSafeInteger(args[2]) && args[2] > 0, "SDK supplies an epoch timestamp");
    assert.deepEqual(args[3], {}, "No framework attributes exist in this synthetic runtime");
    assert.deepEqual(args[4], event.attributes);
    assert.equal(args[5], true);
    assert.equal(args[6], undefined);
    assert.equal(args[7], undefined);
    assert.deepEqual(args[8], []);
  });
  const outgoing = JSON.stringify(harness.bridgeCalls);
  for (const value of [...Object.values(canaries), String(product.price)]) {
    assert.ok(!outgoing.includes(value), `Custom-event arguments exclude canary ${value}`);
  }
  for (const route of harness.navigation) {
    assert.ok(!outgoing.includes(route.params.reference), "Generated order reference stays out of custom-event arguments");
  }
}

function assertCompleted(harness) {
  assert.equal(harness.store.getState().cart.length, 0);
  assert.equal(harness.errors.length, 0);
  assert.equal(harness.navigation.length, 1);
  assert.equal(harness.navigation[0].pathname, "/order-confirmation");
  assert.match(harness.navigation[0].params.reference, /^GS-\d{6}$/);
}

test("committed disabled singleton exercises checkout and direct calls without importing SDK", async () => {
  const h = createHarness();
  const submit = placeOrder(h.render());
  submit();
  assertCompleted(h);
  submit(); // stale rendered handler reaches cart rejection
  placeOrder(h.render({ fields: { ...validFields, email: "invalid" } }))();
  h.telemetry.demoCheckoutTelemetry.attempted();
  h.telemetry.demoCheckoutTelemetry.rejected("empty_or_invalid_cart");
  h.telemetry.demoCheckoutTelemetry.rejected("invalid_delivery_fields");
  h.telemetry.demoCheckoutTelemetry.completed();
  await settle();
  assert.equal(h.telemetry.DEMO_CHECKOUT_COLLECTION_ENABLED, false);
  assert.deepEqual(h.sdkLoads, []);
  assert.deepEqual(h.loadedSdkFiles(), []);
  assert.deepEqual(h.lifecycle, []);
  assertOutgoing(h, []);
});

test("enabled checkout runs the real singleton sender through locked SDK JS to bridge in order", async () => {
  const h = createHarness({ enabled: true });
  await h.initialize();
  assert.deepEqual(h.lifecycle, ["start"]);
  const submit = placeOrder(h.render());
  submit();
  assertCompleted(h);
  submit();
  await settle();
  assertOutgoing(h, [expected("attempted"), expected("completed"),
    expected("attempted"), expected("rejected", "empty_or_invalid_cart")]);
  assert.equal(h.navigation.length, 1);
  assert.equal(h.errors.length, 1);
  assert.equal(h.sdkLoads.length, 4, "Each actual sender import executes");
  for (const file of ["index.js", "measure.js", "measureInternal.js", "events/customEventCollector.js",
    "events/signalProcessor.js", "native/measureBridge.js", "utils/attributeValueValidator.js"]) {
    assert.ok(h.loadedSdkFiles().includes(`lib/module/${file}`), `Real SDK module loaded: ${file}`);
  }
});

test("disabled singleton sends nothing even when the SDK JS already started", async () => {
  const h = createHarness();
  await h.initialize();
  const submit = placeOrder(h.render());
  submit();
  assertCompleted(h);
  submit();
  placeOrder(h.render({ fields: { ...validFields, email: "invalid" } }))();
  await settle();
  assert.deepEqual(h.lifecycle, ["start"]);
  assert.deepEqual(h.sdkLoads, [], "Disabled tracker never invokes its SDK import");
  assertOutgoing(h, []);
});

for (const field of ["name", "email", "address"]) {
  test(`enabled checkout rejects invalid ${field} before completion and excludes form/cart canaries`, async () => {
    const h = createHarness({ enabled: true });
    await h.initialize();
    placeOrder(h.render({ fields: { ...validFields, [field]: field === "email" ? "invalid" : " " } }))();
    await settle();
    assertOutgoing(h, [expected("attempted"), expected("rejected", "invalid_delivery_fields")]);
    assert.equal(h.store.getState().cart[0].id, canaries.id);
    assert.equal(h.navigation.length, 0);
    assert.equal(h.errors.length, 1);
  });
}

for (const cart of [[], null, [null]]) {
  test(`enabled checkout rejects stale ${JSON.stringify(cart)} cart before completion`, async () => {
    const h = createHarness({ enabled: true });
    await h.initialize();
    const submit = placeOrder(h.render());
    h.store.setState({ cart });
    submit();
    await settle();
    assertOutgoing(h, [expected("attempted"), expected("rejected", "empty_or_invalid_cart")]);
    assert.equal(h.store.getState().cart, cart);
    assert.equal(h.navigation.length, 0);
    assert.equal(h.errors.length, 1);
  });
}

for (const bridgeFailure of ["throw", "reject"]) {
  test(`real SDK isolates native bridge ${bridgeFailure} without changing checkout outcomes`, async () => {
    const h = createHarness({ enabled: true, bridgeFailure });
    await h.initialize();
    const submit = placeOrder(h.render());
    assert.doesNotThrow(submit);
    assertCompleted(h);
    assert.doesNotThrow(submit);
    await settle();
    assertOutgoing(h, [expected("attempted"), expected("completed"),
      expected("attempted"), expected("rejected", "empty_or_invalid_cart")]);
    assert.equal(h.navigation.length, 1);
    assert.equal(h.errors.length, 1);
  });
}

test("real sender isolates rejected SDK import before any native event call", async () => {
  const h = createHarness({ enabled: true, sdkImportFailure: true });
  assert.doesNotThrow(placeOrder(h.render()));
  assertCompleted(h);
  await settle();
  assert.equal(h.sdkLoads.length, 2);
  assertOutgoing(h, []);
});

test("real sender isolates SDK uninitialized rejection without changing successful checkout", async () => {
  const h = createHarness({ enabled: true });
  assert.doesNotThrow(placeOrder(h.render()));
  assertCompleted(h);
  await settle();
  assert.equal(h.sdkLoads.length, 2);
  assertOutgoing(h, []);
});
