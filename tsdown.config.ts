import { fileURLToPath } from "node:url";
import { defineConfig } from "tsdown";

export default defineConfig({
  cwd: process.cwd(),
  entry: ["index.ts"],
  outDir: "dist",
  format: "esm",
  platform: "neutral",
  target: "es2015",
  clean: true,
  minify: true,
  sourcemap: true,
  dts: true,
  deps: {
    onlyBundle: [],
  },
  copy: [
    { from: fileURLToPath(new URL("./LICENSE", import.meta.url)), to: "." },
  ],
});
