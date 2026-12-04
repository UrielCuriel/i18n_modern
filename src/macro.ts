/**
 * Bun macros: compile locales while bundling, so the bundle carries the
 * compiled messages and not the parser.
 *
 *   import { locale } from "i18n_modern/macro" with { type: "macro" };
 *   const es = locale("./locales/es.json"); // inlined at build time
 *
 * Paths are resolved from the directory where `bun build` runs.
 */
import { compileDirectory, compileFile } from "./fs";
import type { CompiledLocale } from "./compiled";

export function locale(path: string): CompiledLocale {
  return compileFile(path);
}

export function locales(directory: string): Record<string, CompiledLocale> {
  return compileDirectory(directory);
}
