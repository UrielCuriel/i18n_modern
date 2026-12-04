/**
 * Runtime-only build: no tokenizer and no parser, it only runs locales
 * compiled ahead of time with the CLI, the Bun macro or `compileLocale`.
 * This is the entry meant for browsers and desktop webviews.
 */
import { I18nCore } from "./core";
import type { ILocales } from "./types";

export class I18nModern<T extends ILocales = ILocales> extends I18nCore<T> {}

export { matchLocale } from "./core";
export type { I18nInstance } from "./core";
export { isCompiledLocale } from "./compiled";
export type { CompiledLocale } from "./compiled";
export type * from "./types";
