/**
 * Framework-free store, compatible with the Svelte store contract:
 *
 *   const i18n$ = toStore(i18n);
 *   // <p>{$i18n$.t("home.title")}</p>
 */
import type { I18nInstance } from "./core";

export interface I18nStore<I extends I18nInstance = I18nInstance> {
  subscribe: (run: (value: I) => void) => () => void;
}

export function toStore<I extends I18nInstance>(i18n: I): I18nStore<I> {
  return {
    subscribe(run) {
      run(i18n);
      return i18n.subscribe(() => run(i18n));
    },
  };
}
