import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { compileScript, parse } from "vue/compiler-sfc";

function compileVue(source, location) {
  const { descriptor, errors } = parse(source, { filename: location });
  assert.equal(errors.length, 0, `${location}: ${errors.join("\n")}`);
  assert(
    descriptor.scriptSetup?.lang === "ts",
    `${location}: expected <script setup lang="ts">`,
  );
  return compileScript(descriptor, { id: "readme", inlineTemplate: true })
    .content;
}

// Give every snippet its own module in the same consumer as the packed API tests.
export function writeReadmeExamples(consumer, directory, name) {
  const output = join(consumer, "examples", name);
  mkdirSync(output, { recursive: true });
  const markdown = readFileSync(join(directory, "README.md"), "utf8");
  const lines = markdown.split(/\r?\n/);
  let count = 0;

  for (let i = 0; i < lines.length; i++) {
    const fence = /^ {0,3}```\s*(ts|typescript|vue)(?:\s.*)?$/.exec(lines[i]);
    if (!fence) continue;

    const start = i + 1;
    const location = `${name}/README.md:${start + 1}`;
    i = start;
    while (i < lines.length && !/^ {0,3}```\s*$/.test(lines[i])) i++;
    assert(i < lines.length, `${location}: unclosed code fence`);
    const source = lines.slice(start, i).join("\n");
    assert(source.trim(), `${location}: empty example`);

    // Preserve Markdown line numbers for TypeScript diagnostics.
    const code =
      fence[1] === "vue"
        ? compileVue(source, location)
        : "\n".repeat(start) + source;
    writeFileSync(join(output, `README.md.${start + 1}.ts`), code);
    count++;
  }

  assert(count > 0, `${name}/README.md: no TypeScript or Vue examples found`);
  console.log(
    `${name}/README.md: extracted ${count} example${count === 1 ? "" : "s"}`,
  );
}
