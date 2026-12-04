/**
 * Helpers for processes with a file system: a Bun or Node server, a CLI, or
 * the main process of a desktop app. Uses only `node:fs`, which Bun and
 * Node both provide.
 */
import { readFileSync, readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { compileLocale } from "./compiler";
import type { CompiledLocale } from "./compiled";
import type { ILocales, LocaleLoader, LocaleSource } from "./types";

const LOCALE_ID = /^[A-Za-z0-9_-]+$/;

/**
 * Loader that reads `<directory>/<locale>.json` on demand.
 * `new I18nModern({ defaultLocale: "en", loader: fileLoader("./locales") })`
 */
export function fileLoader(directory: string): LocaleLoader {
  return async (locale) => {
    if (!LOCALE_ID.test(locale)) {
      throw new Error(`i18n_modern: invalid locale id "${locale}"`);
    }
    const text = await readFile(join(directory, `${locale}.json`), "utf8");
    return JSON.parse(text) as LocaleSource;
  };
}

/** Reads and compiles one locale file. */
export function compileFile(path: string): CompiledLocale {
  return compileLocale(JSON.parse(readFileSync(path, "utf8")) as ILocales);
}

/** Reads and compiles every `<locale>.json` of a directory, by locale id. */
export function compileDirectory(
  directory: string
): Record<string, CompiledLocale> {
  const out: Record<string, CompiledLocale> = {};
  for (const file of readdirSync(directory).sort()) {
    if (file.endsWith(".json")) {
      out[file.slice(0, -5)] = compileFile(join(directory, file));
    }
  }
  return out;
}
