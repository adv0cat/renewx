import assert from "node:assert/strict";
import { effectScope, nextTick, watchEffect } from "vue";
import { action, adapter, store, watch } from "@renewx/core";
import { initLogger } from "@renewx/logger";
import { useStore } from "@renewx/vue3";

const logs = [];
const stopLogging = initLogger((...args) => logs.push(args));
const counter = store(0, "packed-counter");
const doubled = adapter(counter, (value) => value * 2);
const snapshots = [];
const stopWatching = watch([counter, doubled], (values) =>
  snapshots.push(values),
);
const scope = effectScope();
const vueValues = [];

try {
  scope.run(() => {
    const ref = useStore(counter);
    watchEffect(() => vueValues.push(ref.value));
  });
  action(counter, (value, amount) => value + amount, "increment")(2);
  await nextTick();

  assert.deepEqual(snapshots, [
    [0, 0],
    [2, 4],
  ]);
  assert.deepEqual(vueValues, [0, 2]);
  assert(logs.some(([name]) => name === "packed-counter.increment:"));
  console.log(
    "Packed consumer: ESM imports and cross-package reactivity passed",
  );
} finally {
  scope.stop();
  stopWatching();
  stopLogging();
  doubled.off();
  counter.off();
}
