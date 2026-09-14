import assert from "node:assert/strict";
import { effectScope, nextTick, watchEffect } from "vue";
import { store } from "@renewx/core";
import { useStore } from "@renewx/vue3";

async function check() {
  const source = store(0);
  const scope = effectScope();
  const ref = scope.run(() => useStore(source))!;
  const values: number[] = [];

  try {
    scope.run(() => watchEffect(() => values.push(ref.value)));
    source.set(1);
    await nextTick();
    assert.deepEqual(values, [0, 1]);

    ref.value = 2;
    assert.equal(source.get(), 2);
    if (false) {
      // @ts-expect-error Old peer versions must preserve the ref's state type.
      ref.value = "invalid";
    }
  } finally {
    scope.stop();
    source.off();
  }
}

void check();
