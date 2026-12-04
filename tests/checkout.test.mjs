import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);
const product = {
  id: "gift-1",
  name: "Gift box",
  description: "A thoughtful gift",
  category: "gifts",
  imageUrl: "https://example.com/gift.jpg",
  emoji: "gift",
  price: 20,
  quantity: 2,
  rating: 4.5,
  reviewCount: 10,
  featured: true,
};

// Run the real TSX handler with platform boundaries stubbed. Live UI checks
// complement these component/handler unit tests; this is not a native renderer.
function loadSource(path, modules) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
    fileName: path,
  });
  const exports = {};
  vm.runInNewContext(outputText, {
    exports,
    require: (name) => {
      assert.ok(Object.hasOwn(modules, name), `Unexpected import: ${name}`);
      return modules[name];
    },
  });
  return exports;
}

const { getCartItems } = loadSource("../src/utils/cart.ts", {});

function createStore(cart) {
  const storage = {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  };
  const store = loadSource("../src/store/shop-store.ts", {
    "@react-native-async-storage/async-storage": storage,
    zustand: require("zustand"),
    "zustand/middleware": require("zustand/middleware"),
    "@/utils/cart": { getCartItems },
  });
  store.useShopStore.setState({ cart });
  return store;
}

function renderCheckout(cart, fields = { name: "Ada", email: "ada@example.com", address: "1 Gift Road" }) {
  const { useShopStore, cartSubtotal } = createStore(cart);
  const calls = { navigation: [], errors: [], telemetry: [] };
  let hookIndex = 0;
  const select = (selector) => selector(useShopStore.getState());
  select.getState = useShopStore.getState;
  const { default: CheckoutScreen } = loadSource("../src/app/checkout.tsx", {
    react: {
      useState: () => hookIndex++ === 0
        ? [fields, () => {}]
        : ["", (message) => calls.errors.push(message)],
    },
    "react/jsx-runtime": require("react/jsx-runtime"),
    "react-native": {
      KeyboardAvoidingView: "KeyboardAvoidingView",
      Platform: { OS: "android" },
      ScrollView: "ScrollView",
      StyleSheet: { create: (styles) => styles },
      Text: "Text",
      TextInput: "TextInput",
      View: "View",
    },
    "expo-router": { router: { replace: (route) => calls.navigation.push(route) } },
    "react-native-safe-area-context": { SafeAreaView: "SafeAreaView" },
    "@/components/shop/ui": { EmptyState: "EmptyState", PrimaryButton: "PrimaryButton" },
    "@/app/(tabs)/cart": { OrderSummary: "OrderSummary" },
    "@/constants/tokens": { colors: {} },
    "@/store/shop-store": { cartSubtotal, useShopStore: select },
    "@/utils/cart": { getCartItems },
    "@/utils/demo-checkout-telemetry": {
      demoCheckoutTelemetry: {
        attempted: () => calls.telemetry.push(["attempted"]),
        rejected: (reason) => calls.telemetry.push(["rejected", reason]),
        completed: () => calls.telemetry.push(["completed"]),
      },
    },
  });
  return { tree: CheckoutScreen(), calls, useShopStore };
}

function findElement(tree, predicate) {
  if (!tree || typeof tree !== "object") return undefined;
  if (predicate(tree)) return tree;
  for (const child of [tree.props?.children].flat(Infinity)) {
    const match = findElement(child, predicate);
    if (match) return match;
  }
}

const invalidCarts = [
  ["null", null],
  ["undefined", undefined],
  ["object with items", { items: [product] }],
  ["string", "cart"],
  ["null item", [null]],
  ["missing fields", [{}]],
  ["sparse array", Array(1)],
  ["negative price", [{ ...product, price: -1 }]],
  ["string price", [{ ...product, price: "20" }]],
  ["NaN price", [{ ...product, price: NaN }]],
  ["infinite price", [{ ...product, price: Infinity }]],
  ["zero quantity", [{ ...product, quantity: 0 }]],
  ["negative quantity", [{ ...product, quantity: -1 }]],
  ["fractional quantity", [{ ...product, quantity: 1.5 }]],
  ["missing quantity", [{ ...product, quantity: undefined }]],
  ["blank id", [{ ...product, id: " " }]],
  ["invalid name", [{ ...product, name: {} }]],
  ["overflowing subtotal", [{ ...product, price: Number.MAX_VALUE }]],
  ["partly invalid cart", [product, null]],
];

for (const [name, cart] of invalidCarts) {
  test(`invalid cart (${name}) is safe in totals, checkout, and cart actions`, () => {
    assert.equal(getCartItems(cart).length, 0);
    const { cartItemCount, cartSubtotal, useShopStore } = createStore(cart);
    assert.equal(cartItemCount(cart), 0);
    assert.equal(cartSubtotal(cart), 0);
    const { tree, calls } = renderCheckout(cart);
    assert.ok(findElement(tree, (element) => element.type === "EmptyState"));
    assert.equal(calls.navigation.length, 0);
    useShopStore.getState().updateQuantity(product.id, 1);
    assert.equal(useShopStore.getState().cart.length, 0);
    useShopStore.setState({ cart });
    useShopStore.getState().removeFromCart(product.id);
    assert.equal(useShopStore.getState().cart.length, 0);
    useShopStore.setState({ cart });
    useShopStore.getState().addToCart(product);
    assert.equal(useShopStore.getState().cart[0].quantity, 1);
  });
}

test("empty cart uses the existing recovery action", () => {
  const { tree, calls } = renderCheckout([]);
  const empty = findElement(tree, (element) => element.type === "EmptyState");
  empty.props.action.props.onPress();
  assert.deepEqual(calls.navigation, ["/discover"]);
});

test("valid cart retains identity, quantities, and totals", () => {
  const cart = [product, { ...product, id: "gift-2", quantity: 3, price: 5 }];
  assert.equal(getCartItems(cart), cart);
  const { cartItemCount, cartSubtotal } = createStore(cart);
  assert.equal(cartItemCount(cart), 5);
  assert.equal(cartSubtotal(cart), 55);
  assert.equal(getCartItems([{ ...product, price: 0 }]).length, 1);
});

test("normal checkout clears the cart and replaces the route with confirmation", () => {
  const { tree, calls, useShopStore } = renderCheckout([product]);
  const button = findElement(tree, (element) => element.props?.label?.startsWith("Place demo order"));
  assert.equal(button.props.label, "Place demo order · $45.95");
  button.props.onPress();
  assert.equal(calls.errors.length, 0);
  assert.equal(useShopStore.getState().cart.length, 0);
  assert.equal(calls.navigation.length, 1);
  assert.equal(calls.navigation[0].pathname, "/order-confirmation");
  assert.match(calls.navigation[0].params.reference, /^GS-\d{6}$/);
  assert.deepEqual(calls.telemetry, [["attempted"], ["completed"]]);
  button.props.onPress();
  assert.equal(calls.navigation.length, 1);
  assert.deepEqual(calls.telemetry.slice(2), [
    ["attempted"], ["rejected", "empty_or_invalid_cart"],
  ]);
});

for (const fields of [
  { name: " ", email: "ada@example.com", address: "1 Gift Road" },
  { name: "Ada", email: "invalid", address: "1 Gift Road" },
  { name: "Ada", email: "ada@example.com", address: " " },
]) {
  test(`invalid ${!fields.name.trim() ? "name" : !fields.email.includes("@") ? "email" : "address"} preserves the cart`, () => {
    const { tree, calls, useShopStore } = renderCheckout([product], fields);
    findElement(tree, (element) => element.props?.label?.startsWith("Place demo order")).props.onPress();
    assert.deepEqual(calls.errors, ["Please enter your name, email, and delivery address."]);
    assert.equal(calls.navigation.length, 0);
    assert.equal(useShopStore.getState().cart.length, 1);
    assert.deepEqual(calls.telemetry, [
      ["attempted"], ["rejected", "invalid_delivery_fields"],
    ]);
  });
}

for (const cart of [null, [], [null]]) {
  test("cart removed or corrupted after render cannot complete an order", () => {
    const { tree, calls, useShopStore } = renderCheckout([product]);
    useShopStore.setState({ cart });
    findElement(tree, (element) => element.props?.label?.startsWith("Place demo order")).props.onPress();
    assert.equal(calls.navigation.length, 0);
    assert.deepEqual(calls.errors, ["Your bag is empty. Add a gift before checking out."]);
    assert.equal(useShopStore.getState().cart, cart);
    assert.deepEqual(calls.telemetry, [
      ["attempted"], ["rejected", "empty_or_invalid_cart"],
    ]);
  });
}

test("normal cart quantity and remove actions keep their existing behavior", () => {
  const { useShopStore } = createStore([product]);
  useShopStore.getState().updateQuantity(product.id, 1);
  assert.equal(useShopStore.getState().cart[0].quantity, 3);
  useShopStore.getState().addToCart(product);
  assert.equal(useShopStore.getState().cart[0].quantity, 4);
  useShopStore.getState().updateQuantity(product.id, -4);
  assert.equal(useShopStore.getState().cart.length, 0);
  useShopStore.getState().addToCart(product);
  useShopStore.getState().removeFromCart(product.id);
  assert.equal(useShopStore.getState().cart.length, 0);
});
