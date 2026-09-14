import { describe, expect, it } from "vitest";
import { effectScope, nextTick, watchEffect } from "vue";
import { store } from "@renewx/core";
import { useStore } from "../src/useStore";

describe("useStore reactivity", () => {
  it("notifies Vue effects when the store changes", async () => {
    const source = store(0);
    const scope = effectScope();
    const values: number[] = [];

    try {
      scope.run(() => {
        const ref = useStore(source);
        watchEffect(() => values.push(ref.value));
      });

      source.set(2);
      await nextTick();
      expect(values).toEqual([0, 2]);
    } finally {
      scope.stop();
      source.off();
    }
  });

  it("unsubscribes the ref when its owning scope stops", async () => {
    const source = store(0);
    const owner = effectScope();
    const observer = effectScope();
    const ref = owner.run(() => useStore(source))!;
    const values: number[] = [];

    try {
      // Keep the observer alive to distinguish binding cleanup from effect cleanup.
      observer.run(() => watchEffect(() => values.push(ref.value)));
      source.set(1);
      await nextTick();
      expect(values).toEqual([0, 1]);

      owner.stop();
      source.set(2);
      await nextTick();
      expect(source.isOff()).toBe(false);
      expect(ref.value).toBe(2);
      expect(values).toEqual([0, 1]);
    } finally {
      owner.stop();
      observer.stop();
      source.off();
    }
  });

  it("keeps another scope subscribed to the same store", async () => {
    const source = store(0);
    const first = effectScope();
    const second = effectScope();
    const firstValues: number[] = [];
    const secondValues: number[] = [];

    try {
      first.run(() => {
        const ref = useStore(source);
        watchEffect(() => firstValues.push(ref.value));
      });
      second.run(() => {
        const ref = useStore(source);
        watchEffect(() => secondValues.push(ref.value));
      });

      first.stop();
      source.set(3);
      await nextTick();
      expect(firstValues).toEqual([0]);
      expect(secondValues).toEqual([0, 3]);
    } finally {
      first.stop();
      second.stop();
      source.off();
    }
  });
});
