import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);
const product = {
  id: "saved-gift", name: "Gift box", description: "A thoughtful gift",
  category: "gifts", imageUrl: "https://example.com/gift.jpg", emoji: "gift",
  price: 20, quantity: 2, rating: 4.5, reviewCount: 10, featured: true,
};
const record = (cart, wishlistIds = []) => JSON.stringify({ state: { cart, wishlistIds }, version: 0 });
const flush = () => new Promise((resolve) => setImmediate(resolve));

// Execute source consumers and real Zustand persist. Only platform boundaries
// and React hooks are stubbed; this is not a native or React renderer test.
function loadSource(path, modules) {
  const { outputText } = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    fileName: path,
  });
  const exports = {};
  vm.runInNewContext(outputText, { exports, console, require: (name) => {
    assert.ok(Object.hasOwn(modules, name), `Unexpected import: ${name}`);
    return modules[name];
  } });
  return exports;
}
const cartUtils = loadSource("../src/utils/cart.ts", {});
const currency = loadSource("../src/utils/currency.ts", {});
const telemetry = loadSource("../src/utils/demo-checkout-telemetry.ts", {});
assert.equal(telemetry.DEMO_CHECKOUT_COLLECTION_ENABLED, false);
function find(tree, predicate) {
  if (!tree || typeof tree !== "object") return;
  if (predicate(tree)) return tree;
  for (const child of [tree.props?.children].flat(Infinity)) {
    const match = find(child, predicate);
    if (match) return match;
  }
}
const button = (tree, prefix) => find(tree, (element) => element.props?.label?.startsWith(prefix));
const isEmpty = (tree) => !!find(tree, (element) => element.type === "EmptyState");

function setup(initial) {
  let saved = initial;
  const reads = [];
  const storage = {
    // Capture the value when the read starts, then control its completion.
    getItem: (key) => new Promise((resolve, reject) => reads.push({ key, snapshot: saved, resolve, reject })),
    setItem: (_key, value) => { saved = value; return Promise.resolve(); },
    removeItem: () => { saved = null; return Promise.resolve(); },
  };
  const store = loadSource("../src/store/shop-store.ts", {
    "@react-native-async-storage/async-storage": storage,
    zustand: require("zustand"), "zustand/middleware": require("zustand/middleware"),
    "@/utils/cart": cartUtils,
  });
  const navigation = [];
  const errors = [];
  const select = (selector) => selector(store.useShopStore.getState());
  select.getState = store.useShopStore.getState;
  const router = { push: (route) => navigation.push(route), replace: (route) => navigation.push(route) };
  const common = {
    "react/jsx-runtime": require("react/jsx-runtime"),
    "react-native": {
      KeyboardAvoidingView: "KeyboardAvoidingView", Platform: { OS: "android" },
      ScrollView: "ScrollView", StyleSheet: { create: (styles) => styles },
      Text: "Text", TextInput: "TextInput", View: "View",
    },
    "expo-router": { router }, "react-native-safe-area-context": { SafeAreaView: "SafeAreaView" },
    "@/components/shop/ui": { EmptyState: "EmptyState", PrimaryButton: "PrimaryButton" },
    "@/constants/tokens": { colors: {} }, "@/store/shop-store": { ...store, useShopStore: select },
    "@/utils/cart": cartUtils, "@/utils/currency": currency,
    "@/utils/demo-checkout-telemetry": telemetry,
  };
  const cart = loadSource("../src/app/(tabs)/cart.tsx", {
    ...common, "@/components/shop/cart-item": { CartItem: "CartItem" },
  });
  let hookIndex = 0;
  const checkout = loadSource("../src/app/checkout.tsx", {
    ...common, react: { useState: () => hookIndex++ === 0
      ? [{ name: "Ada", email: "ada@example.com", address: "1 Gift Road" }, () => {}]
      : ["", (error) => errors.push(error)] },
    "@/app/(tabs)/cart": { OrderSummary: cart.OrderSummary },
  });
  const detail = loadSource("../src/app/product/[id].tsx", {
    ...common, react: { useState: () => [false, () => {}] },
    "expo-router": { router, useLocalSearchParams: () => ({ id: "new-gift" }) },
    "expo-symbols": { SymbolView: "SymbolView" },
    "@/components/shop/product-image": { ProductImage: "ProductImage" },
    "@/data/products": { getProductById: () => ({ ...product, id: "new-gift" }) },
  });
  return {
    ...store, reads, navigation, errors, saved: () => saved,
    cart: () => cart.default(), checkout: () => { hookIndex = 0; return checkout.default(); },
    add: () => button(detail.default(), "Add to bag").props.onPress(),
    release: async (index = 0) => { reads[index].resolve(reads[index].snapshot); await flush(); },
    reject: async () => { reads[0].reject(new Error("controlled read failure")); await flush(); },
  };
}
function assertEmpty(s) {
  assert.ok(isEmpty(s.cart()));
  assert.ok(isEmpty(s.checkout()));
  assert.equal(button(s.checkout(), "Place demo order"), undefined);
}
function submit(s) {
  button(s.cart(), "Checkout").props.onPress();
  assert.equal(s.navigation.at(-1), "/checkout");
  button(s.checkout(), "Place demo order").props.onPress();
  assert.equal(s.errors.length, 0);
  assert.equal(s.navigation.at(-1).pathname, "/order-confirmation");
  assertEmpty(s);
  assert.equal(JSON.parse(s.saved()).state.cart.length, 0);
}

test("pending saved cart cannot return after source add and checkout clear", async () => {
  const s = setup(record([product]));
  assertEmpty(s);
  assert.equal(s.useShopStore.persist.hasHydrated(), false);
  s.add();
  assert.equal(button(s.checkout(), "Place demo order").props.label, "Place demo order · $25.95");
  submit(s);
  await s.release();
  assert.equal(s.useShopStore.persist.hasHydrated(), true);
  assertEmpty(s);
  assert.equal(s.useShopStore.getState().cart.length, 0);
});

test("pending saved empty cart cannot erase a source add", async () => {
  const s = setup(record([]));
  s.add();
  await s.release();
  assert.equal(s.useShopStore.getState().cart[0].id, "new-gift");
  submit(s);
});

for (const timing of ["before", "after"]) {
  test(`clear ${timing} hydration stays empty across fresh hydration`, async () => {
    const s = setup(record([product]));
    if (timing === "after") await s.release();
    s.useShopStore.getState().clearCart();
    if (timing === "before") await s.release();
    assertEmpty(s);
    const next = setup(s.saved());
    await next.release();
    assertEmpty(next);
  });
}

test("untouched saved cart hydrates with totals, quantity/remove controls and normal checkout", async () => {
  const s = setup(record([product], ["saved-wish"]));
  assertEmpty(s);
  await s.release();
  assert.equal(button(s.cart(), "Checkout").props.label, "Checkout · $45.95");
  find(s.cart(), (e) => e.type === "CartItem").props.onChangeQuantity(1);
  assert.equal(s.useShopStore.getState().cart[0].quantity, 3);
  find(s.cart(), (e) => e.type === "CartItem").props.onRemove();
  assertEmpty(s);
  s.add();
  submit(s);
  assert.equal(s.useShopStore.getState().wishlistIds[0], "saved-wish");
});

test("cart mutation preserves default saved wishlist precedence", async () => {
  const s = setup(record([product], ["saved-wish"]));
  s.add();
  s.useShopStore.getState().toggleWishlist("local-wish");
  await s.release();
  assert.equal(s.useShopStore.getState().cart[0].id, "new-gift");
  assert.equal(s.useShopStore.getState().wishlistIds.join(), "saved-wish");
});

test("later untouched rehydrate still accepts saved cart", async () => {
  const s = setup(record([product]));
  await s.release();
  const pending = s.useShopStore.persist.rehydrate();
  await s.release(1);
  await pending;
  assert.equal(s.useShopStore.getState().cart[0].id, product.id);
});

test("untouched rehydrate after a previous cart mutation accepts the saved array", async () => {
  const s = setup(record([product]));
  await s.release();
  s.add();
  const before = s.useShopStore.getState().cart;
  const pending = s.useShopStore.persist.rehydrate();
  await s.release(1);
  await pending;
  const after = s.useShopStore.getState().cart;
  assert.notEqual(after, before);
  assert.equal(JSON.stringify(after), JSON.stringify(before));
});

for (const order of [[0, 1], [1, 0]]) {
  test(`overlapping reads resolved ${order.join(" then ")} cannot restore a cleared cart`, async () => {
    const s = setup(record([product]));
    s.add();
    const pending = s.useShopStore.persist.rehydrate();
    s.useShopStore.getState().clearCart();
    await s.release(order[0]);
    await s.release(order[1]);
    await pending;
    assert.equal(s.reads.length, 2);
    assert.equal(s.useShopStore.persist.hasHydrated(), true);
    assertEmpty(s);
    assert.equal(JSON.parse(s.saved()).state.cart.length, 0);
  });
}

const malformed = [
  ["absent", null], ["invalid JSON", '{"state":'], ["null envelope", "null"],
  ["missing state", "{}"], ["null state", '{"state":null,"version":0}'],
  ["missing cart", '{"state":{"wishlistIds":[]},"version":0}'],
  ["null cart", record(null)], ["object cart", record({ items: [product] })],
  ["string cart", record("cart")], ["null item", record([null])],
  ["missing fields", record([{}])], ["mixed cart", record([product, null])],
  ["invalid quantity", record([{ ...product, quantity: 0 }])],
  ["invalid price", record([{ ...product, price: "20" }])],
];
for (const [name, raw] of malformed) {
  test(`${name}: deferred hydration is safe and source recovery checkout clears`, async () => {
    const s = setup(raw);
    assertEmpty(s);
    await s.release();
    assertEmpty(s);
    s.add();
    submit(s);
  });
  test(`${name}: pending record cannot erase newer source cart`, async () => {
    const s = setup(raw);
    s.add();
    await s.release();
    assert.equal(s.useShopStore.getState().cart[0].id, "new-gift");
    submit(s);
  });
}

test("rejected read keeps empty consumers safe and allows source recovery", async () => {
  const s = setup(record([product]));
  await s.reject();
  assertEmpty(s);
  assert.equal(s.useShopStore.persist.hasHydrated(), false);
  s.add();
  submit(s);
});
