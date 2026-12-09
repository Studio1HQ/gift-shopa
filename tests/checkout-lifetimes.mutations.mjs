// Run explicitly, never concurrently with other work that reads application source.
// Application bytes change only inside try/finally and must match on return.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dirname, "..");
const output = resolve(process.argv[2] ?? "/var/tmp/gift-shopa-checkout-lifetimes");
mkdirSync(output, { recursive: true });
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const checkout = "src/app/checkout.tsx";
const telemetry = "src/utils/demo-checkout-telemetry.ts";
const paths = [checkout, telemetry, "src/store/shop-store.ts", "src/utils/cart.ts", "package.json", "package-lock.json"];
const originals = Object.fromEntries(paths.map((path) => [path, readFileSync(resolve(root, path))]));
const hashes = () => Object.fromEntries(paths.map((path) => [path, sha(readFileSync(resolve(root, path)))]));
const before = hashes();
const require = createRequire(import.meta.url);
const sdkRoot = dirname(require.resolve("@measuresh/react-native/package.json"));
const sdkPackage = JSON.parse(readFileSync(resolve(sdkRoot, "package.json")));
const lockEntry = JSON.parse(originals["package-lock.json"]).packages["node_modules/@measuresh/react-native"];
assert.equal(sdkPackage.version, lockEntry.version);
function git(...args) {
  const result = spawnSync("git", args, { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}
const head = git("rev-parse", "--verify", "HEAD");
const report = { head, node: process.version, sourceBefore: before,
  sdk: { version: sdkPackage.version, lockEntry }, runs: [] };
function run(label, pattern) {
  const trace = resolve(output, `${label}.jsonl`);
  writeFileSync(trace, "");
  const result = spawnSync(process.execPath, ["--test", "--test-reporter=tap",
    ...(pattern ? [`--test-name-pattern=${pattern}`] : []),
    "tests/checkout-lifetimes-sdk.integration.test.mjs"], {
    cwd: root, encoding: "utf8", timeout: 60000,
    env: { ...process.env, CHECKOUT_LIFETIME_TRACE: trace },
  });
  const text = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  writeFileSync(resolve(output, `${label}.tap`), text);
  const traces = readFileSync(trace, "utf8").trim().split("\n").filter(Boolean).map(JSON.parse);
  report.runs.push({ label, status: result.status, signal: result.signal,
    sourceHashes: hashes(), traces: traces.map((entry) => ({ mode: entry.mode,
      events: entry.final.bridgeCalls.map((args) => args[0].name) })) });
  return { result, text, traces };
}
function replaceExactly(source, oldText, newText) {
  assert.equal(source.split(oldText).length - 1, 1, `Mutation anchor must be unique: ${oldText}`);
  return source.replace(oldText, newText);
}
try {
  assert.equal(run("baseline").result.status, 0, "Unmodified lifetime suite passes");
  writeFileSync(resolve(root, checkout), replaceExactly(originals[checkout].toString(),
    "    demoCheckoutTelemetry.completed();",
    "    demoCheckoutTelemetry.completed();\n    demoCheckoutTelemetry.completed();"));
  const duplicate = run("negative-duplicate-completion", "enabled-resolve");
  assert.equal(duplicate.result.status, 1, "Duplicate-completion mutation must fail assertions");
  assert.match(duplicate.text, /First order has one attempt and one completion/);
  assert.deepEqual(duplicate.traces[0].final.bridgeCalls.map((args) => args[0].name),
    ["demo_checkout_attempted", "demo_checkout_completed", "demo_checkout_completed"]);
  writeFileSync(resolve(root, checkout), originals[checkout]);
  assert.deepEqual(hashes(), before, "Exact bytes restored between mutations");

  // Wrong policy: one completion for the singleton's entire process lifetime.
  let suppressed = replaceExactly(originals[telemetry].toString(),
    "  return {\n    attempted:", "  let completedOnce = false;\n  return {\n    attempted:");
  suppressed = replaceExactly(suppressed,
    '    completed: () => emit("demo_checkout_completed"),',
    '    completed: () => { if (completedOnce) return; completedOnce = true; emit("demo_checkout_completed"); },');
  writeFileSync(resolve(root, telemetry), suppressed);
  const suppression = run("negative-singleton-suppression", "enabled-resolve");
  assert.equal(suppression.result.status, 1, "Singleton suppression mutation must fail assertions");
  assert.match(suppression.text, /exactly two attempts and two completions across distinct hosts/);
  assert.deepEqual(suppression.traces[0].final.bridgeCalls.map((args) => args[0].name),
    ["demo_checkout_attempted", "demo_checkout_completed", "demo_checkout_attempted"]);
} finally {
  for (const path of [checkout, telemetry]) writeFileSync(resolve(root, path), originals[path]);
  report.sourceAfter = hashes();
  report.exactSourceRestoration = JSON.stringify(before) === JSON.stringify(report.sourceAfter);
  writeFileSync(resolve(output, "mutation-report.json"), `${JSON.stringify(report, null, 2)}\n`);
  assert.deepEqual(report.sourceAfter, before, "All protected source bytes restored");
}
assert.equal(run("restored").result.status, 0, "Restored source lifetime suite passes");
const loaded = new Set();
for (const run of report.runs) {
  const traces = readFileSync(resolve(output, `${run.label}.jsonl`), "utf8").trim().split("\n").filter(Boolean).map(JSON.parse);
  for (const trace of traces) for (const file of trace.final.loadedSdkFiles) loaded.add(file);
}
report.sdk.executedFileSha256 = Object.fromEntries([...loaded].sort().map((file) =>
  [file, sha(readFileSync(resolve(sdkRoot, file)))]));
writeFileSync(resolve(output, "mutation-report.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log("PASS: baseline 4/4; duplicate completion detected; singleton suppression detected; exact bytes restored; rerun 4/4.");
console.log(`Exact traces and provenance: ${output}`);
