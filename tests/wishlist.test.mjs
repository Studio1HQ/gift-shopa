import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);
// An alternate source root permits exact-revision baseline comparisons without
// replacing the locked Zustand implementation or copying application logic.
const root = process.env.WISHLIST_SOURCE_ROOT ?? resolve(import.meta.dirname, "..");
function loadSource(path, modules = {}) {
  const { outputText } = ts.transpileModule(readFileSync(resolve(root, path), "utf8"), {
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
    setTimeout: () => 0,
  }, { filename: path });
  return exports;
}
const data = loadSource("src/data/products.ts");
const { products } = data;
const product = products[0];
const other = products[1];
const { getCartItems } = loadSource("src/utils/cart.ts");
const cart = [{ ...product, quantity: 2 }];
const plain = (value) => JSON.parse(JSON.stringify(value));

function createStore(wishlistIds, { missing = false, deferred = false } = {}) {
  const record = { state: { cart, ...(missing ? {} : { wishlistIds }) }, version: 0 };
  // AsyncStorage's string/Promise boundary is stubbed, not persist or JSON storage.
  const snapshot = JSON.stringify(record);
  let release;
  const pending = new Promise((resolveRead) => { release = () => resolveRead(snapshot); });
  const writes = [];
  const reads = [];
  const storage = {
    getItem: (key) => {
      reads.push(key);
      return deferred ? pending : Promise.resolve(snapshot);
    },
    setItem: async (key, value) => { writes.push({ key, value }); },
    removeItem: async () => {},
  };
  const store = loadSource("src/store/shop-store.ts", {
    "@react-native-async-storage/async-storage": storage,
    zustand: require("zustand"),
    "zustand/middleware": require("zustand/middleware"),
    "@/utils/cart": { getCartItems },
  });
  async function hydrate() {
    if (deferred) release();
    for (let step = 0; step < 50 && !store.useShopStore.persist.hasHydrated(); step++) {
      await Promise.resolve();
    }
    assert.equal(store.useShopStore.persist.hasHydrated(), true, "real persist completed hydration");
    assert.deepEqual(reads, ["gift-shopa-store"]);
  }
  return { ...store, hydrate, writes, snapshot };
}

function renderConsumers(store) {
  const select = (selector) => selector(store.useShopStore.getState());
  const modules = {
    react: { useState: (initial) => [initial, () => {}] },
    "react/jsx-runtime": require("react/jsx-runtime"),
    "react-native": {
      ScrollView: "ScrollView", Pressable: "Pressable", Text: "Text", View: "View",
      StyleSheet: { create: (styles) => styles },
    },
    "expo-router": {
      router: { push: () => {}, replace: () => {} },
      useLocalSearchParams: () => ({ id: product.id }),
    },
    "expo-symbols": { SymbolView: "SymbolView" },
    "react-native-safe-area-context": { SafeAreaView: "SafeAreaView" },
    "@/components/shop/ui": { EmptyState: "EmptyState", PrimaryButton: "PrimaryButton" },
    "@/components/shop/product-image": { ProductImage: "ProductImage" },
    "./product-image": { ProductImage: "ProductImage" },
    "@/constants/tokens": loadSource("src/constants/tokens.ts"),
    "@/data/products": data,
    "@/store/shop-store": { useShopStore: select },
    "@/utils/currency": loadSource("src/utils/currency.ts"),
  };
  const { ProductCard } = loadSource("src/components/shop/product-card.tsx", modules);
  const { default: Wishlist } = loadSource("src/app/(tabs)/wishlist.tsx", {
    ...modules, "@/components/shop/product-card": { ProductCard },
  });
  const { default: Detail } = loadSource("src/app/product/[id].tsx", modules);
  return { Wishlist, Detail, ProductCard };
}
function elements(tree, predicate) {
  if (!tree || typeof tree !== "object") return [];
  return [
    ...(predicate(tree) ? [tree] : []),
    ...[tree.props?.children].flat(Infinity).flatMap((child) => elements(child, predicate)),
  ];
}

const cases = [
  ["null", null, []],
  ["object", { ids: [product.id] }, []],
  ["number", 42, []],
  ["string containing a product id", `prefix-${product.id}-suffix`, []],
  ["empty string", "", []],
  ["boolean", false, []],
  ["mixed array", [null, product.id, 3, {}, other.id, false], [product.id, other.id]],
  ["invalid-only array", [null, {}, 3, false], []],
  ["mixed strings stay exact", [null, "", " ", 3, "unknown-id", product.id, product.id, [other.id]], ["", " ", "unknown-id", product.id, product.id]],
  ["empty array", [], []],
  ["valid list", [product.id, other.id], [product.id, other.id]],
  ["strings stay exact", ["", " ", "unknown-id", product.id, product.id], ["", " ", "unknown-id", product.id, product.id]],
];

for (const [name, persisted, expected] of cases) {
  test(`serialized ${name}: hydration keeps only string IDs`, async () => {
    const store = createStore(persisted);
    await store.hydrate();
    assert.deepEqual(plain(store.useShopStore.getState().wishlistIds), expected);
    assert.deepEqual(plain(store.useShopStore.getState().cart), cart);
  });
  for (const consumer of ["Wishlist", "Detail", "ProductCard"]) {
    test(`serialized ${name}: actual ${consumer} consumer`, async () => {
      const store = createStore(persisted);
      await store.hydrate();
      const components = renderConsumers(store);
      const tree = consumer === "ProductCard"
        ? components.ProductCard({ product }) : components[consumer]();
      const saved = expected.includes(product.id);
      if (consumer === "Wishlist") {
        const cards = elements(tree, (el) => el.type === components.ProductCard);
        assert.deepEqual(cards.map((el) => el.props.product.id), plain(products.filter((p) => expected.includes(p.id)).map((p) => p.id)));
      } else if (consumer === "Detail") {
        assert.equal(elements(tree, (el) => el.props?.label?.includes("wishlist"))[0].props.label,
          saved ? "Remove from wishlist" : "Save to wishlist");
      } else {
        assert.equal(elements(tree, (el) => el.props?.accessibilityLabel === (saved ? `Remove ${product.name} from wishlist` : `Save ${product.name}`)).length, 1);
      }
    });
  }
  test(`serialized ${name}: actual toggle adds/removes and writes JSON`, async () => {
    const store = createStore(persisted);
    await store.hydrate();
    const expectedOnce = expected.includes(product.id)
      ? expected.filter((id) => id !== product.id) : [...expected, product.id];
    store.useShopStore.getState().toggleWishlist(product.id);
    assert.deepEqual(plain(store.useShopStore.getState().wishlistIds), expectedOnce);
    const saved = JSON.parse(store.writes.at(-1).value);
    assert.equal(store.writes.at(-1).key, "gift-shopa-store");
    assert.deepEqual(saved.state.wishlistIds, expectedOnce);
    assert.deepEqual(saved.state.cart, cart);
    store.useShopStore.getState().toggleWishlist(product.id);
    const expectedTwice = expectedOnce.includes(product.id)
      ? expectedOnce.filter((id) => id !== product.id) : [...expectedOnce, product.id];
    assert.deepEqual(plain(store.useShopStore.getState().wishlistIds), expectedTwice);
  });
}

test("absent wishlist field retains initial empty list", async () => {
  const store = createStore(undefined, { missing: true });
  await store.hydrate();
  assert.deepEqual(plain(store.useShopStore.getState().wishlistIds), []);
});

test("real detail and product-card wishlist button callbacks update the store", async () => {
  const store = createStore(null);
  await store.hydrate();
  const { Detail, ProductCard } = renderConsumers(store);
  elements(Detail(), (el) => el.props?.label === "Save to wishlist")[0].props.onPress();
  assert.deepEqual(plain(store.useShopStore.getState().wishlistIds), [product.id]);
  elements(ProductCard({ product }), (el) => el.props?.accessibilityLabel === `Remove ${product.name} from wishlist`)[0].props.onPress();
  assert.deepEqual(plain(store.useShopStore.getState().wishlistIds), []);
});

test("wishlist hydration leaves normal cart controls and totals unchanged", async () => {
  const store = createStore(null);
  await store.hydrate();
  const state = () => store.useShopStore.getState();
  assert.equal(store.cartItemCount(state().cart), 2);
  assert.equal(store.cartSubtotal(state().cart), product.price * 2);
  state().addToCart(product);
  assert.equal(state().cart[0].quantity, 3);
  state().updateQuantity(product.id, -1);
  assert.equal(state().cart[0].quantity, 2);
  state().removeFromCart(product.id);
  assert.equal(state().cart.length, 0);
  state().addToCart(other);
  state().clearCart();
  assert.equal(state().cart.length, 0);
});

test("deferred serialized malformed wishlist normalizes after pending read", async () => {
  const store = createStore(null, { deferred: true });
  assert.equal(store.useShopStore.persist.hasHydrated(), false);
  const { Wishlist, Detail, ProductCard } = renderConsumers(store);
  assert.doesNotThrow(() => { Wishlist(); Detail(); ProductCard({ product }); });
  await store.hydrate();
  assert.doesNotThrow(() => { Wishlist(); Detail(); ProductCard({ product }); });
  assert.deepEqual(plain(store.useShopStore.getState().wishlistIds), []);
});
