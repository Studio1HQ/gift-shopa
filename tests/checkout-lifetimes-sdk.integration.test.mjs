import assert from "node:assert/strict";
import { appendFileSync } from "node:fs";
import test from "node:test";
import { canaries, createHarness, placeOrder, product, settle, validFields } from "./helpers/demo-sdk-harness.mjs";

const eventNames = ["demo_checkout_attempted", "demo_checkout_completed",
  "demo_checkout_attempted", "demo_checkout_completed"];
const attributes = { schema_version: 1, checkout_mode: "demo", traffic_classification: "unclassified" };

function nodes(tree, type) {
  if (!tree || typeof tree !== "object") return [];
  return [...(tree.type === type ? [tree] : []),
    ...[tree.props?.children].flat(Infinity).flatMap((child) => nodes(child, type))];
}

// Use the screen's TextInput callbacks, not direct hook-slot assignment.
function editFields(host, fields) {
  for (const [field, value] of Object.entries(fields)) {
    const input = nodes(host.tree, "TextInput").find((node) => node.key === field);
    assert.ok(input, `Input exists: ${field}`);
    input.props.onChangeText(value);
  }
}

for (const mode of ["enabled-resolve", "enabled-reject", "source-disabled", "disabled-sdk-started"]) {
  test(`distinct checkout lifetimes: ${mode}`, async () => {
    const enabled = mode.startsWith("enabled");
    const h = createHarness({ enabled, pendingBridge: true });
    const trace = { mode, checkpoints: [] };
    const hosts = [];
    const secondProduct = { ...product, id: `${canaries.id}_SECOND`, name: `${canaries.productName}_SECOND`, price: 42.37 };
    const secondFields = Object.fromEntries(Object.entries(validFields).map(([key, value]) =>
      [key, key === "email" ? `SECOND_${value}` : `${value}_SECOND`]));
    const checkpoint = (phase) => trace.checkpoints.push({ phase,
      events: structuredClone(h.bridgeCalls),
      pending: h.bridgePromises.filter((entry) => entry.status === "pending").length,
      settlements: h.bridgePromises.map((entry) => entry.status),
      cart: structuredClone(h.store.getState().cart),
      navigation: structuredClone(h.navigation),
      renders: hosts.map((host) => host.renders.length) });
    async function silent(phase, count) {
      await settle();
      checkpoint(phase);
      assert.equal(h.bridgeCalls.length, enabled ? count : 0, `${phase} emits no submit events`);
    }
    try {
      if (mode !== "source-disabled") await h.initialize();
      const singleton = h.telemetry.demoCheckoutTelemetry;
      const store = h.store;
      assert.equal(h.store.getState().cart.length, 0);
      h.store.getState().addToCart(product);
      assert.equal(h.store.getState().cart[0].quantity, 1, "Real addToCart sets quantity, not fixture quantity");
      await silent("add-cart-1", 0);
      const first = h.mountCheckout(); hosts.push(first);
      await silent("mount-host-1", 0);
      editFields(first, validFields);
      assert.deepEqual(structuredClone(first.slots[0]), validFields);
      await silent("edit-host-1", 0);
      placeOrder(first.tree)();
      await settle();
      checkpoint("complete-1");
      assert.equal(h.store.getState().cart.length, 0);
      assert.equal(h.navigation.length, 1);
      assert.equal(h.bridgePromises.length, enabled ? 2 : 0, "First order has one attempt and one completion");
      first.dispose();
      await silent("dispose-host-1", 2);
      const disposedRenderCount = first.renders.length;

      // Same store, telemetry object, VM and SDK cache. No render helper reseeds cart.
      h.store.getState().addToCart(secondProduct);
      assert.equal(first.renders.length, disposedRenderCount, "Disposed subscription stays removed");
      assert.equal(h.store.getState().cart[0].id, secondProduct.id);
      await silent("add-cart-2", 2);
      const second = h.mountCheckout(); hosts.push(second);
      assert.equal(first.telemetry, singleton);
      assert.equal(second.telemetry, singleton);
      assert.equal(h.store, store);
      assert.deepEqual(structuredClone(second.slots[0]), { name: "", email: "", address: "" }, "New host has fresh form state");
      await silent("mount-host-2", 2);
      editFields(second, secondFields);
      assert.deepEqual(structuredClone(second.slots[0]), secondFields);
      await silent("edit-host-2", 2);
      assert.ok(h.bridgePromises.every((entry) => entry.status === "pending"), "First bridge calls stay pending through second host");
      placeOrder(second.tree)();
      await settle();
      checkpoint("complete-2");
      second.dispose();
      const secondDisposedRenderCount = second.renders.length;
      checkpoint("dispose-host-2");
      assert.deepEqual(h.bridgeCalls.map((args) => args[0].name), enabled ? eventNames : [],
        "exactly two attempts and two completions across distinct hosts");
      assert.equal(h.navigation.length, 2, "Both legitimate demo orders navigate");
      assert.equal(h.store.getState().cart.length, 0, "Both orders clear the real store cart");
      assert.deepEqual(h.errors, []);
      assert.equal(h.bridgePromises.length, enabled ? 4 : 0);
      assert.ok(h.bridgePromises.every((entry) => entry.status === "pending"), "All bridge promises stay pending through disposal");
      for (const args of h.bridgeCalls) {
        assert.equal(args.length, 9);
        assert.equal(args[1], "custom");
        assert.ok(Number.isSafeInteger(args[2]) && args[2] > 0);
        assert.deepEqual(args[3], {});
        assert.deepEqual(args[4], attributes);
        assert.equal(args[5], true);
        assert.equal(args[6], undefined);
        assert.equal(args[7], undefined);
        assert.deepEqual(args[8], []);
      }
      for (const route of h.navigation) {
        assert.equal(route.pathname, "/order-confirmation");
        assert.match(route.params.reference, /^GS-\d{6}$/);
      }
      const outgoing = JSON.stringify(h.bridgeCalls);
      for (const value of [...Object.values(canaries), ...Object.values(secondFields),
        secondProduct.id, secondProduct.name, String(product.price), String(secondProduct.price),
        ...h.navigation.map((route) => route.params.reference)]) {
        assert.ok(!outgoing.includes(value), `Custom events exclude synthetic form/cart/order canary: ${value}`);
      }
      // Reverse settlement order after both disposals; rejection must remain handled.
      for (const entry of [...h.bridgePromises].reverse()) entry.settle(mode === "enabled-reject" ? "reject" : "resolve");
      await silent("settle-after-both-disposals", 4);
      assert.equal(first.renders.length, disposedRenderCount);
      assert.equal(second.renders.length, secondDisposedRenderCount);
      assert.deepEqual(h.bridgeSettlements.map((entry) => entry.index), enabled ? [3, 2, 1, 0] : []);
      assert.equal(h.navigation.length, 2);
      assert.ok(h.bridgePromises.every((entry) => entry.status !== "pending"));
      assert.equal(h.telemetry.DEMO_CHECKOUT_COLLECTION_ENABLED, enabled);
      assert.equal(h.sdkLoads.length, enabled ? 4 : 0);
      assert.deepEqual(h.lifecycle, mode === "source-disabled" ? [] : ["start"]);
      if (enabled) {
        for (const file of ["measure.js", "measureInternal.js", "events/customEventCollector.js",
          "events/signalProcessor.js", "native/measureBridge.js"]) {
          assert.ok(h.loadedSdkFiles().includes(`lib/module/${file}`), `Locked SDK module executed: ${file}`);
        }
      } else if (mode === "source-disabled") assert.deepEqual(h.loadedSdkFiles(), []);
    } finally {
      // Failure evidence must not leave subscriptions or rejected promises behind.
      for (const host of hosts) host.dispose();
      for (const entry of h.bridgePromises) if (entry.status === "pending") entry.settle("resolve");
      await settle();
      trace.final = { bridgeCalls: h.bridgeCalls, sdkLoads: h.sdkLoads,
        loadedSdkFiles: h.loadedSdkFiles(), lifecycle: h.lifecycle, errors: h.errors,
        navigation: h.navigation, settlementOrder: h.bridgeSettlements, settlements: h.bridgePromises.map((entry) => entry.status) };
      if (process.env.CHECKOUT_LIFETIME_TRACE) appendFileSync(process.env.CHECKOUT_LIFETIME_TRACE, `${JSON.stringify(trace)}\n`);
    }
  });
}
