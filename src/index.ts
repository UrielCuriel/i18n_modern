/**
 * Module to get translation from a locales variable
 * @author: Uriel Curiel <urielcuriel@outlook.com>
 */
import { resolveNode } from "./compiled";
import { compileLocale } from "./compiler";
import { I18nCore } from "./core";
import type { IFormatParam, ILocales } from "./types";

/**
 * Full build: accepts raw locale objects and compiles them when they are
 * loaded. Use `i18n_modern/runtime` when every locale is precompiled.
 */
export class I18nModern<T extends ILocales = ILocales> extends I18nCore<T> {
  protected static override compiler = compileLocale;

  /**
   * function to get a translation from a raw translation value
   * @deprecated kept for compatibility, use `get`
   */
  getTranslation(
    translation: any,
    values?: IFormatParam,
    defaultTranslation?: string,
    contextKey?: string
  ): string | undefined {
    const root = compileLocale({ t: translation, d: defaultTranslation } as any)
      .r.k;
    return resolveNode(
      root.t,
      values,
      { locale: this.locale, strict: false },
      contextKey,
      typeof root.d === "object" && !Array.isArray(root.d) ? undefined : root.d
    );
  }
}

export { compileLocale } from "./compiler";
export { matchLocale } from "./core";
export type { I18nInstance } from "./core";
export { isCompiledLocale } from "./compiled";
export type { CompiledLocale } from "./compiled";
export type * from "./types";
