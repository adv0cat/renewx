import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  accessSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL("../", import.meta.url));
const npm = process.env.npm_execpath;
assert(npm, "Run this check with npm run check:peers");
const temporary = mkdtempSync(join(tmpdir(), "renewx-minimum-peers-"));
const cases = [
  { workspace: "vue3", peers: { "@renewx/core": "0.1.4", vue: "3.3.1" } },
  { workspace: "logger", peers: { "@renewx/core": "0.2.0" } },
];

function run(args, cwd) {
  const result = spawnSync(process.execPath, args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, npm_config_cache: join(temporary, "npm-cache") },
  });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
}

try {
  for (const { workspace, peers } of cases) {
    const pkg = JSON.parse(
      readFileSync(join(root, "packages", workspace, "package.json"), "utf8"),
    );
    const archive = join(
      root,
      "artifacts",
      `renewx-${workspace}-${pkg.version}.tgz`,
    );
    accessSync(archive); // npm run pack must validate these archives first.
    const directory = join(temporary, workspace);
    mkdirSync(directory);
    writeFileSync(
      join(directory, "package.json"),
      JSON.stringify({
        private: true,
        type: "module",
        dependencies: { ...peers, [pkg.name]: `file:${archive}` },
      }),
    );
    run(
      [
        npm,
        "install",
        "--ignore-scripts",
        "--no-audit",
        "--no-fund",
        "--package-lock=false",
      ],
      directory,
    );
    copyFileSync(
      join(root, "fixtures/minimum-peers", `${workspace}.mts`),
      join(directory, "index.mts"),
    );
    writeFileSync(
      join(directory, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: {
          target: "ES2015",
          lib: ["ES2015", "DOM"],
          module: "ESNext",
          // Older published core declarations use extensionless relative imports.
          moduleResolution: "bundler",
          strict: true,
          skipLibCheck: false,
          noEmit: true,
          types: ["node"],
          typeRoots: [join(root, "node_modules/@types")],
        },
        files: ["index.mts"],
      }),
    );
    run(
      [require.resolve("typescript/bin/tsc"), "-p", "tsconfig.json"],
      directory,
    );
    run([join(directory, "index.mts")], directory);
    console.log(
      `${pkg.name}: minimum peer types and runtime passed (${JSON.stringify(peers)})`,
    );
  }
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
