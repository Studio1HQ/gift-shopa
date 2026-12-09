import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import vm from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);
const root = resolve(import.meta.dirname, "../..");
const sdkRoot = dirname(require.resolve("@measuresh/react-native/package.json"));
const sdkPackage = JSON.parse(readFileSync(resolve(sdkRoot, "package.json"), "utf8"));
const lock = JSON.parse(readFileSync(resolve(root, "package-lock.json"), "utf8"));
assert.equal(sdkPackage.version, lock.packages["node_modules/@measuresh/react-native"].version);
const sdkEntry = resolve(sdkRoot, sdkPackage.exports["."].default);

export const canaries = {
  name: "CANARY_FORM_NAME_91",
  email: "CANARY_FORM_EMAIL_92@example.invalid",
  address: "CANARY_FORM_ADDRESS_93",
  id: "CANARY_CART_ID_94",
  productName: "CANARY_CART_NAME_95",
  description: "CANARY_CART_DESCRIPTION_96",
  imageUrl: "https://example.invalid/CANARY_CART_IMAGE_97",
  category: "CANARY_CART_CATEGORY_98",
};
export const product = {
  id: canaries.id, name: canaries.productName, description: canaries.description,
  imageUrl: canaries.imageUrl, category: canaries.category, emoji: "gift",
  price: 73.21, quantity: 3, rating: 4.5, reviewCount: 10, featured: true,
};
export const validFields = { name: canaries.name, email: canaries.email, address: canaries.address };
export const settle = () => new Promise((done) => setImmediate(done));

// Each scenario gets a fresh JS realm, SDK module cache, store and bridge recorder.
// No provider, native implementation, native renderer or persisted hydration runs.
export function createHarness({ enabled = false, bridgeFailure, sdkImportFailure = false, pendingBridge = false } = {}) {
  const bridgeCalls = [];
  const bridgePromises = [];
  const bridgeSettlements = [];
  const sdkLoads = [];
  const lifecycle = [];
  const native = {
    start: () => { lifecycle.push("start"); },
    stop: () => { lifecycle.push("stop"); },
    getDynamicConfig: async () => null,
    trackEvent: (...args) => {
      bridgeCalls.push(structuredClone(args));
      if (pendingBridge) return new Promise((resolve, reject) => {
        const entry = { status: "pending", settle(outcome) {
          assert.equal(entry.status, "pending");
          entry.status = outcome;
          bridgeSettlements.push({ index: bridgePromises.indexOf(entry), outcome });
          if (outcome === "resolve") resolve();
          else reject(new Error("synthetic delayed bridge rejection"));
        } };
        bridgePromises.push(entry);
      });
      if (bridgeFailure === "throw") throw new Error("synthetic bridge throw");
      if (bridgeFailure === "reject") return Promise.reject(new Error("synthetic bridge rejection"));
      return Promise.resolve();
    },
  };
  const context = vm.createContext({
    performance, crypto,
    console: Object.fromEntries(["debug", "log", "info", "warn", "error"].map((key) => [key, () => {}])),
    // Keep SDK error-handler installation inside this synthetic runtime.
    HermesInternal: { hasPromise: () => true, enablePromiseRejectionTracker: () => {} },
  });
  context.global = context;
  const nativePlatform = {
    NativeModules: { MeasureModule: native }, Platform: { OS: "android" },
    NativeEventEmitter: class { removeAllListeners() {} addListener() {} },
  };
  function evaluate(source, filename, resolveImport, transformers) {
    const { outputText } = ts.transpileModule(source, {
      fileName: filename,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, allowJs: true },
      transformers,
    });
    const module = { exports: {} };
    const wrapper = vm.runInContext(`(function(require, module, exports) {\n${outputText}\n})`, context, { filename });
    wrapper(resolveImport, module, module.exports);
    return module.exports;
  }
  const sdkCache = new Map();
  function loadSdk(file = sdkEntry) {
    if (sdkCache.has(file)) return sdkCache.get(file);
    const result = evaluate(readFileSync(file, "utf8"), file, (name) => {
      if (name === "react-native") return nativePlatform;
      assert.ok(name.startsWith("."), `Unexpected SDK external import: ${name}`);
      return loadSdk(resolve(dirname(file), name));
    });
    sdkCache.set(file, result);
    return result;
  }
  function loadApp(path, modules, transformers) {
    const filename = resolve(root, path);
    return evaluate(readFileSync(filename, "utf8"), filename, (name) => {
      assert.ok(Object.hasOwn(modules, name), `Unexpected app import: ${name}`);
      return modules[name]();
    }, transformers);
  }
  // Enable only the singleton's literal in the in-memory test compilation.
  // Keep the real sender (including its dynamic SDK import) and tracker unchanged.
  let flagDeclarations = 0;
  const telemetry = loadApp("src/utils/demo-checkout-telemetry.ts", {
    "@measuresh/react-native": () => {
      sdkLoads.push("@measuresh/react-native");
      if (sdkImportFailure) throw new Error("synthetic SDK import failure");
      return loadSdk();
    },
  }, { before: [(ctx) => (source) => {
    const visit = (node) => {
      if (ts.isVariableDeclaration(node) && node.name.getText() === "DEMO_CHECKOUT_COLLECTION_ENABLED") {
        flagDeclarations += 1;
        assert.equal(node.initializer.kind, ts.SyntaxKind.FalseKeyword, "Committed collection must remain disabled");
        if (enabled) return ctx.factory.updateVariableDeclaration(node, node.name,
          node.exclamationToken, node.type, ctx.factory.createTrue());
      }
      return ts.visitEachChild(node, visit, ctx);
    };
    return ts.visitNode(source, visit);
  }] });
  assert.equal(flagDeclarations, 1);
  const { getCartItems } = loadApp("src/utils/cart.ts", {});
  const store = loadApp("src/store/shop-store.ts", {
    "@react-native-async-storage/async-storage": () => ({ getItem: () => null, setItem() {}, removeItem() {} }),
    "zustand": () => require("zustand"),
    "zustand/middleware": () => require("zustand/middleware"),
    "@/utils/cart": () => ({ getCartItems }),
  });
  const errors = [], navigation = [];
  function loadCheckout(react) {
    const select = (selector) => selector(store.useShopStore.getState());
    select.getState = store.useShopStore.getState;
    const { default: Checkout } = loadApp("src/app/checkout.tsx", {
      "react": () => react,
      "react/jsx-runtime": () => require("react/jsx-runtime"),
      "react-native": () => ({ ...nativePlatform, KeyboardAvoidingView: "KeyboardAvoidingView",
        ScrollView: "ScrollView", Text: "Text", TextInput: "TextInput", View: "View", StyleSheet: { create: (value) => value } }),
      "expo-router": () => ({ router: { replace: (route) => navigation.push(route) } }),
      "react-native-safe-area-context": () => ({ SafeAreaView: "SafeAreaView" }),
      "@/components/shop/ui": () => ({ EmptyState: "EmptyState", PrimaryButton: "PrimaryButton" }),
      "@/app/(tabs)/cart": () => ({ OrderSummary: "OrderSummary" }),
      "@/constants/tokens": () => ({ colors: {} }),
      "@/store/shop-store": () => ({ ...store, useShopStore: select }),
      "@/utils/cart": () => ({ getCartItems }),
      "@/utils/demo-checkout-telemetry": () => telemetry,
    });
    return Checkout;
  }
  function render({ cart = [product], fields = validFields } = {}) {
    store.useShopStore.setState({ cart });
    let hook = 0;
    return loadCheckout({ useState: () => hook++ === 0 ? [fields, () => {}] : ["", (error) => errors.push(error)] })();
  }
  // A small hook host, not a React/native renderer. Unlike legacy render(), this
  // never seeds or replaces the store. State slots survive store-driven renders.
  function mountCheckout() {
    const slots = [];
    const renders = [];
    let hook = 0, tree, disposed = false;
    const Checkout = loadCheckout({ useState: (initial) => {
      const index = hook++;
      if (!(index in slots)) slots[index] = typeof initial === "function" ? initial() : initial;
      return [slots[index], (next) => {
        slots[index] = typeof next === "function" ? next(slots[index]) : next;
        if (index === 1) errors.push(slots[index]);
        rerender();
      }];
    } });
    function rerender() {
      assert.equal(disposed, false, "Disposed host must not render");
      hook = 0;
      tree = Checkout();
      renders.push({ cart: store.useShopStore.getState().cart,
        fields: { ...slots[0] }, error: slots[1], tree });
      return tree;
    }
    const unsubscribe = store.useShopStore.subscribe(rerender);
    rerender();
    function dispose() { disposed = true; unsubscribe(); }
    return { get tree() { return tree; }, slots, renders, rerender, dispose,
      telemetry: telemetry.demoCheckoutTelemetry };
  }
  return { telemetry, bridgeCalls, sdkLoads, lifecycle, errors, navigation, render, mountCheckout, bridgePromises, bridgeSettlements,
    store: store.useShopStore,
    initialize: async () => { await loadSdk().Measure.init({ config: { autoStart: true, enableLogging: false } }); },
    loadedSdkFiles: () => [...sdkCache.keys()].map((file) => file.slice(sdkRoot.length + 1)),
  };
}

export function placeOrder(tree) {
  function find(node) {
    if (!node || typeof node !== "object") return;
    if (node.type === "PrimaryButton" && node.props.label.startsWith("Place demo order")) return node;
    for (const child of [node.props?.children].flat(Infinity)) {
      const result = find(child);
      if (result) return result;
    }
  }
  const button = find(tree);
  assert.ok(button, "Checkout submit button exists");
  return () => button.props.onPress();
}
