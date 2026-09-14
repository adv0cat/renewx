import assert from "node:assert/strict";
import { store, type Unsubscribe } from "@renewx/core";
import { initLogger } from "@renewx/logger";

const logs: unknown[][] = [];
const stop: Unsubscribe = initLogger((...args) => logs.push(args));
const source = store(0, "minimum-counter");

try {
  source.set(1);
  assert.deepEqual(
    logs.map(([name]) => name),
    ["minimum-counter.#init:", "minimum-counter.#set:"],
  );
  stop();
  source.set(2);
  assert.equal(logs.length, 2);
} finally {
  stop();
  source.off();
}
