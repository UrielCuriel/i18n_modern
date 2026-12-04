/**
 * React binding. `react` is an optional peer dependency.
 *
 *   const { t, locale, setLocale } = useI18n(i18n);
 */
import { useSyncExternalStore } from "react";
import type { I18nCore } from "./core";
import type { ILocales } from "./types";

export interface I18nBinding<T extends ILocales = ILocales> {
  t: I18nCore<T>["t"];
  locale: string;
  setLocale: (locale: string) => Promise<void>;
}

/**
 * Re-renders the component when the locale or the loaded translations
 * change.
 */
export function useI18n<T extends ILocales = ILocales>(
  i18n: I18nCore<T>
): I18nBinding<T> {
  const snapshot = () => i18n.revision;
  useSyncExternalStore(i18n.subscribe, snapshot, snapshot);
  return {
    t: i18n.t,
    locale: i18n.locale,
    setLocale: (locale) => i18n.setLocale(locale),
  };
}
