import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "acorn";
import { publint } from "publint";
import { formatMessage } from "publint/utils";
import { writeReadmeExamples } from "./readme-examples.mjs";

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL("../", import.meta.url));
const artifacts = join(root, "artifacts");
const temporary = mkdtempSync(join(tmpdir(), "renewx-packages-"));
const consumer = join(temporary, "consumer");
const npm = process.env.npm_execpath;
assert(npm, "Run this check with npm run check:packages");

function run(command, args, cwd = root) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, npm_config_cache: join(temporary, "npm-cache") },
  });
  if (result.error) throw result.error;
  assert.equal(
    result.status,
    0,
    `${command} ${args.join(" ")} failed:\n${result.stdout}${result.stderr}`,
  );
  return result.stdout;
}

try {
  rmSync(artifacts, { recursive: true, force: true });
  mkdirSync(artifacts, { recursive: true });
  cpSync(join(root, "fixtures/package-consumer"), consumer, {
    recursive: true,
  });
  writeReadmeExamples(consumer, root, "root");

  const packed = JSON.parse(
    run(process.execPath, [
      npm,
      "pack",
      "--workspaces",
      "--ignore-scripts",
      "--json",
      "--pack-destination",
      artifacts,
    ]),
  );
  const attw = resolve(
    dirname(require.resolve("@arethetypeswrong/cli/package.json")),
    "dist/index.js",
  );

  for (const item of packed) {
    const files = new Set(item.files.map(({ path }) => path));
    for (const required of [
      "LICENSE",
      "README.md",
      "package.json",
      "dist/index.js",
      "dist/index.js.map",
      "dist/index.d.ts",
    ]) {
      assert(files.has(required), `${item.name}: missing ${required}`);
    }
    for (const file of files) {
      assert(
        !/(^|\/)tests?\//.test(file) && !file.endsWith(".tsbuildinfo"),
        `${item.name}: unexpected development file ${file}`,
      );
    }

    const archive = join(artifacts, item.filename);
    const directory = join(consumer, "node_modules", item.name);
    mkdirSync(directory, { recursive: true });
    run("tar", ["-xf", archive, "--strip-components=1", "-C", directory]);
    writeReadmeExamples(consumer, directory, item.name);
    assert.equal(
      readFileSync(join(directory, "LICENSE"), "utf8"),
      readFileSync(join(root, "LICENSE"), "utf8"),
      `${item.name}: stale license`,
    );

    const { messages, pkg } = await publint({
      pkgDir: directory,
      pack: false,
      level: "warning",
      strict: true,
    });
    assert.equal(
      messages.length,
      0,
      messages.map((message) => formatMessage(message, pkg)).join("\n"),
    );
    run(process.execPath, [
      attw,
      archive,
      "--profile",
      "esm-only",
      "--no-definitely-typed",
      "--no-color",
      "--no-emoji",
    ]);

    assert.deepEqual(
      pkg.dependencies ?? {},
      {},
      `${item.name}: runtime dependencies changed`,
    );
    const peers = new Set(Object.keys(pkg.peerDependencies ?? {}));
    const javascript = readFileSync(join(directory, "dist/index.js"), "utf8");
    const ast = parse(javascript, { ecmaVersion: 2015, sourceType: "module" });
    for (const node of ast.body) {
      if (node.source) {
        assert(
          peers.has(node.source.value),
          `${item.name}: unexpected import ${node.source.value}`,
        );
      }
    }
    assert.match(javascript, /\/\/# sourceMappingURL=index\.js\.map\s*$/);
    const map = JSON.parse(
      readFileSync(join(directory, "dist/index.js.map"), "utf8"),
    );
    assert(
      map.sources.length > 0 && map.sourcesContent?.some(Boolean),
      `${item.name}: missing original sources`,
    );
    console.log(
      `${item.name}: package contents, publint, attw and ES2015 syntax passed`,
    );
  }

  // Reuse Vue's installed dependencies, while all RenewX imports resolve from the archives.
  symlinkSync(
    join(root, "node_modules/vue"),
    join(consumer, "node_modules/vue"),
    "junction",
  );
  const tsc = require.resolve("typescript/bin/tsc");
  for (const resolution of ["NodeNext", "bundler"]) {
    run(
      process.execPath,
      [
        tsc,
        "--project",
        join(consumer, "tsconfig.json"),
        "--module",
        resolution === "NodeNext" ? "NodeNext" : "ESNext",
        "--moduleResolution",
        resolution,
      ],
      consumer,
    );
    console.log(
      `Packed consumer and README examples: ${resolution} typecheck passed`,
    );
  }
  process.stdout.write(
    run(process.execPath, [join(consumer, "runtime.mjs")], consumer),
  );
  console.log(`Validated npm archives: ${artifacts}`);
} catch (error) {
  // Never leave failed or only partially validated archives available for publishing.
  rmSync(artifacts, { recursive: true, force: true });
  throw error;
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
