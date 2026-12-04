/**
 * React binding. `react` is an optional peer dependency.
 *
 *   const { t, locale, setLocale } = useI18n(i18n);
 */
import { useSyncExternalStore } from "react";
import type { I18nInstance } from "./core";

export interface I18nBinding<I extends I18nInstance = I18nInstance> {
  /** keeps the typed keys of the instance */
  t: I["t"];
  locale: string;
  setLocale: (locale: string) => Promise<void>;
}

/**
 * Re-renders the component when the locale or the loaded translations
 * change.
 */
export function useI18n<I extends I18nInstance>(i18n: I): I18nBinding<I> {
  const snapshot = () => i18n.revision;
  useSyncExternalStore(i18n.subscribe, snapshot, snapshot);
  return {
    t: i18n.t,
    locale: i18n.locale,
    setLocale: (locale) => i18n.setLocale(locale),
  };
}
