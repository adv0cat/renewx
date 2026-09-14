import {
  action,
  adapter,
  store,
  tx,
  watch,
  type Freeze,
  type Store,
  type Unsubscribe,
} from "@renewx/core";
import { initLogger } from "@renewx/logger";
import { useStore } from "@renewx/vue3";

const counter: Store<number> = store(0);
const increment = action(counter, (value, amount: number) => value + amount);
increment(1);
const derived = adapter([counter, store("label")], ([value, text]) => [
  value,
  text,
]);
const snapshot: readonly [number, string] = derived.get();
const ref = useStore(counter);
const value: number = ref.value;
const unsubscribe: Unsubscribe = watch(counter, (state) => {
  const current: number = state;
});
const stopLogging: Unsubscribe = initLogger(() => {});
const transaction = tx([counter], ([state], amount: number) => {
  state.set(state.get() + amount);
  return state.get();
});
const result: Promise<number> = transaction(1);

// These checks fail if declaration bundling degrades the public API to `any`.
// @ts-expect-error A number store must reject strings.
counter.set("invalid");
// @ts-expect-error Actions preserve their argument types.
increment("invalid");
// @ts-expect-error Read-only stores do not expose set.
counter.readOnly.set(1);
// @ts-expect-error Vue refs preserve the store's state type.
ref.value = "invalid";
const frozen: Freeze<{ values: number[] }> = { values: [1] };
// @ts-expect-error Nested collections remain read-only.
frozen.values.push(2);

unsubscribe();
stopLogging();
