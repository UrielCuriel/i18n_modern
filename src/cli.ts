#!/usr/bin/env node
/**
 * i18n-modern compile <input> <output>
 *
 * <input>  a locale .json file, or a directory with one <locale>.json each
 * <output> the file or directory to write the compiled locales to
 */
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { compileDirectory, compileFile } from "./fs";

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const [command, input, output] = process.argv.slice(2);

if (command !== "compile" || !input || !output) {
  fail(
    "usage: i18n-modern compile <input.json | input-dir> <output.json | output-dir>"
  );
}

try {
  if (statSync(input).isDirectory()) {
    const compiled = compileDirectory(input);
    mkdirSync(output, { recursive: true });
    for (const id of Object.keys(compiled)) {
      writeFileSync(join(output, `${id}.json`), JSON.stringify(compiled[id]));
    }
    console.log(
      `compiled ${Object.keys(compiled).length} locale(s) into ${output}`
    );
  } else {
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, JSON.stringify(compileFile(input)));
    console.log(`compiled ${input} into ${output}`);
  }
} catch (error) {
  fail(
    `i18n-modern: ${error instanceof Error ? error.message : String(error)}`
  );
}
