/**
 * Framework-free store, compatible with the Svelte store contract:
 *
 *   const i18n$ = toStore(i18n);
 *   // <p>{$i18n$.t("home.title")}</p>
 */
import type { I18nCore } from "./core";
import type { ILocales } from "./types";

export interface I18nStore<T extends ILocales = ILocales> {
  subscribe: (run: (value: I18nCore<T>) => void) => () => void;
}

export function toStore<T extends ILocales = ILocales>(
  i18n: I18nCore<T>
): I18nStore<T> {
  return {
    subscribe(run) {
      run(i18n);
      return i18n.subscribe(() => run(i18n));
    },
  };
}
