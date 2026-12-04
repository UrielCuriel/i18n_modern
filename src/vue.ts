/**
 * Vue 3 binding. `vue` is an optional peer dependency.
 *
 *   const { t, locale, setLocale } = useI18n(i18n);
 *   // <p>{{ t("home.title") }}</p>
 */
import { computed, getCurrentScope, onScopeDispose, shallowRef } from "vue";
import type { ComputedRef } from "vue";
import type { I18nInstance } from "./core";

export interface I18nBinding<I extends I18nInstance = I18nInstance> {
  /** keeps the typed keys of the instance */
  t: I["t"];
  locale: ComputedRef<string>;
  setLocale: (locale: string) => Promise<void>;
}

/**
 * `t` and `locale` are reactive: templates and computed values that use
 * them update when the locale or the loaded translations change.
 */
export function useI18n<I extends I18nInstance>(i18n: I): I18nBinding<I> {
  const revision = shallowRef(i18n.revision);
  const stop = i18n.subscribe(() => {
    revision.value = i18n.revision;
  });
  if (getCurrentScope()) {
    onScopeDispose(stop);
  }
  return {
    t: ((key, values, locale) => {
      void revision.value; // track
      return i18n.t(key, values, locale);
    }) as I["t"],
    locale: computed(() => {
      void revision.value;
      return i18n.locale;
    }),
    setLocale: (locale) => i18n.setLocale(locale),
  };
}
