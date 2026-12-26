# @renewx/vue3

[![npm version](https://img.shields.io/npm/v/@renewx/vue3.svg?style=flat)](https://www.npmjs.com/package/@renewx/vue3) [![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/adv0cat/renewx/blob/main/LICENSE)

## Installation

Install via npm:

```bash
npm i @renewx/vue3
```

Or via yarn:

```bash
yarn add @renewx/vue3
```

## Usage

### Store state

`useStore` returns a `ShallowRef<Freeze<T>>` and unsubscribes when the current Vue scope stops.
Use `{ withOff: true }` for stores and adapters owned by the component.
Leave it off for shared stores so other components can keep using them.

```vue
<script setup lang="ts">
import { store } from "@renewx/core";
import { useStore } from "@renewx/vue3";

const user = useStore(store({ nickname: "Alice" }), { withOff: true });
const visible = useStore(store(false), { withOff: true });
</script>

<template>
  <button @click="visible = !visible">Toggle profile</button>
  <span v-if="visible">{{ user.nickname }}</span>
</template>
```

In `useStore`, you can pass a configuration object with the following parameters:

- `withOff: boolean` – when `true`, calls `store.off()` when the scope stops.
- `stateCheck: boolean` – when `false`, state change checks are disabled.

---

## Docs

Read full docs **[here](https://github.com/adv0cat/renewx#readme)**.
