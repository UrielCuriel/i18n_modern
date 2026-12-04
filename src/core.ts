/**
 * Module to get translation from a locales variable
 * @author: Uriel Curiel <urielcuriel@outlook.com>
 */
import {
  findNode,
  isCompiledLocale,
  mergeCompiled,
  resolveNode,
} from "./compiled";
import type { CObject, CompiledLocale } from "./compiled";
import type {
  I18nModernConfig,
  IFormatParam,
  ILocales,
  ILocalesAccessor,
  LocaleKeys,
  LocaleLoader,
  LocaleSource,
} from "./types";

declare const BUILD_VERSION: string;

/**
 * What the framework bindings need from an instance. Written so that an
 * instance with typed keys, `I18nModern<typeof en>`, fits it as well.
 */
export interface I18nInstance {
  t: (key: never, values?: IFormatParam, locale?: string) => string;
  readonly locale: string;
  readonly revision: number;
  subscribe: (listener: () => void) => () => void;
  setLocale: (locale: string) => Promise<void>;
}

export type LocaleCompiler = (locale: ILocales) => CompiledLocale;

function isDevelopmentMode(): boolean {
  try {
    const meta = import.meta as any;
    if (meta && meta.env && meta.env.DEV !== undefined) {
      return meta.env.DEV === true || meta.env.DEV === "true";
    }
  } catch {
    // import.meta is not available in this environment
  }
  if (typeof process !== "undefined" && process.env) {
    return process.env.NODE_ENV === "development";
  }
  return false;
}

function isPlainObject(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mergeRaw(a: Record<string, any>, b: Record<string, any>): ILocales {
  const out: Record<string, any> = { ...a };
  for (const key of Object.keys(b)) {
    out[key] =
      isPlainObject(out[key]) && isPlainObject(b[key])
        ? mergeRaw(out[key], b[key])
        : b[key];
  }
  return out;
}

/**
 * Picks the best available locale for a list of preferences such as
 * `navigator.languages`: an exact match first, then the same language
 * ("es-AR" -> "es", or "es" -> "es-MX"). Returns `fallback` otherwise.
 */
export function matchLocale<F extends string | undefined = undefined>(
  preferred: readonly string[] | string,
  available: readonly string[],
  fallback?: F
): string | F {
  const wanted = typeof preferred === "string" ? [preferred] : preferred;
  const lower = available.map((id) => id.toLowerCase());
  for (const candidate of wanted) {
    const id = candidate.toLowerCase().replace(/_/g, "-");
    const exact = lower.indexOf(id);
    if (exact !== -1) return available[exact];
    const language = id.split("-")[0];
    const parent = lower.indexOf(language);
    if (parent !== -1) return available[parent];
    const sibling = lower.findIndex(
      (other) => other.split("-")[0] === language
    );
    if (sibling !== -1) return available[sibling];
  }
  return fallback as F;
}

function isAccessor(value: unknown): value is ILocalesAccessor {
  return (
    isPlainObject(value) &&
    typeof value.get === "function" &&
    typeof value.set === "function"
  );
}

/**
 * @description: Gets the translation from a locales variable
 * @param {string} defaultLocale - The default locale
 * @param {ILocales} locales - The locales variable
 */
export class I18nCore<T extends ILocales = ILocales> {
  /** Set by the full build; the runtime-only build has no compiler. */
  protected static compiler: LocaleCompiler | undefined;

  #internalLocales: Record<string, LocaleSource> = {};
  #localesGetter: () => Record<string, LocaleSource>;
  #localesSetter: (value: Record<string, LocaleSource>) => void;
  #defaultLocale: string;
  #locale: string;
  #strict = false;
  #loader: LocaleLoader | undefined;
  #missing: I18nModernConfig["missing"];
  #formats: I18nModernConfig["formats"];
  #revision = 0;
  #listeners = new Set<() => void>();
  #loading = new Map<string, Promise<void>>();
  #chains = new Map<string, string[]>();
  #compiledRoots = new WeakMap<object, CObject>();

  ready: Promise<void> = Promise.resolve();

  constructor(
    defaultLocale: string | I18nModernConfig,
    locales?: ILocales | CompiledLocale | string
  ) {
    const config: I18nModernConfig =
      typeof defaultLocale === "string"
        ? { defaultLocale, locales }
        : defaultLocale;

    this.#defaultLocale = config.defaultLocale;
    this.#locale = config.locale ?? config.defaultLocale;
    this.#strict = config.strict === true;
    this.#loader = config.loader;
    this.#missing = config.missing;
    this.#formats = config.formats;

    if (isAccessor(config.locales)) {
      this.#localesGetter = config.locales.get as () => Record<
        string,
        LocaleSource
      >;
      this.#localesSetter = config.locales.set as (
        value: Record<string, LocaleSource>
      ) => void;
    } else {
      this.#localesGetter = () => this.#internalLocales;
      this.#localesSetter = (value) => {
        this.#internalLocales = value;
      };
      if (typeof config.locales === "string") {
        this.ready = this.loadFromUrl(config.locales, config.defaultLocale);
      } else if (config.locales) {
        this.loadFromValue(config.locales, config.defaultLocale);
      }
    }
  }

  static get version(): string {
    return typeof BUILD_VERSION === "string" ? BUILD_VERSION : "dev";
  }

  get defaultLocale(): string {
    return this.#defaultLocale;
  }

  set defaultLocale(value: string) {
    if (value === this.#defaultLocale) return;
    this.#defaultLocale = value;
    this.#chains.clear();
    this.#notify();
  }

  /** The locale `get()` uses when none is given. */
  get locale(): string {
    return this.#locale;
  }

  /** Ids of the locales that are loaded right now. */
  get availableLocales(): string[] {
    return Object.keys(this.#localesGetter());
  }

  hasLocale(locale: string): boolean {
    return Object.prototype.hasOwnProperty.call(this.#localesGetter(), locale);
  }

  /**
   * Changes the current locale. When a `loader` was configured and the
   * locale is not loaded yet, it is loaded first.
   */
  async setLocale(locale: string): Promise<void> {
    if (this.#loader && !this.hasLocale(locale)) {
      await this.load(locale);
    }
    if (locale === this.#locale) return;
    this.#locale = locale;
    this.#notify();
  }

  /**
   * Loads a locale with the configured `loader`. Concurrent calls for the
   * same locale share one request.
   */
  load(locale: string): Promise<void> {
    const loader = this.#loader;
    if (!loader) {
      return Promise.reject(
        new Error("i18n_modern: load() needs a `loader` in the configuration")
      );
    }
    const pending = this.#loading.get(locale);
    if (pending) return pending;

    const promise = (async () => {
      try {
        const loaded: any = await loader(locale);
        // accept `import("./es.json")` style modules
        const data =
          isPlainObject(loaded) && isPlainObject(loaded.default)
            ? loaded.default
            : loaded;
        this.loadFromValue(data, locale);
      } finally {
        this.#loading.delete(locale);
      }
    })();
    this.#loading.set(locale, promise);
    this.ready = promise;
    return promise;
  }

  /**
   * Calls `listener` every time the current locale or the loaded
   * translations change. Returns the function that removes it.
   */
  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  };

  /**
   * Grows every time the locale or the translations change. Useful as a
   * snapshot for stores such as React's `useSyncExternalStore`.
   */
  get revision(): number {
    return this.#revision;
  }

  #notify(): void {
    this.#revision++;
    for (const listener of [...this.#listeners]) {
      listener();
    }
  }

  /**
   * function to load a locales from url using fetch
   * @param localesUrl: string
   * @param localeIdentify: string
   */
  loadFromUrl(localesUrl: string, localeIdentify: string): Promise<void> {
    const readyPromise = (async () => {
      const response = await globalThis.fetch(localesUrl);
      if (!response.ok) {
        throw new Error(
          `Failed to load locales from ${localesUrl}: ${response.status} ${response.statusText}`
        );
      }
      this.loadFromValue((await response.json()) as ILocales, localeIdentify);
    })();

    this.ready = readyPromise;
    return readyPromise;
  }

  /**
   * function to load a locales from a value. Loading the same locale twice
   * adds to what was there, so a locale can be split in several files.
   * @param locales: raw locale object or a precompiled locale
   * @param localeIdentify: string
   */
  loadFromValue(locales: LocaleSource, localeIdentify: string): void {
    const current = this.#localesGetter();
    const existing = current[localeIdentify];
    let next: LocaleSource;

    if (existing === undefined) {
      next = locales;
    } else if (isCompiledLocale(existing) || isCompiledLocale(locales)) {
      next = {
        $i18n: 1,
        r: mergeCompiled(this.#rootOf(existing), this.#rootOf(locales)),
      };
    } else {
      next = mergeRaw(existing, locales);
    }

    this.#localesSetter({ ...current, [localeIdentify]: next });
    this.ready = Promise.resolve();
    this.#notify();
  }

  #rootOf(source: LocaleSource): CObject {
    if (isCompiledLocale(source)) {
      return source.r;
    }
    let root = this.#compiledRoots.get(source);
    if (!root) {
      const compiler = (this.constructor as typeof I18nCore).compiler;
      if (!compiler) {
        throw new Error(
          "i18n_modern/runtime only accepts precompiled locales. " +
            "Compile them with `i18n-modern compile` or import from 'i18n_modern'."
        );
      }
      root = compiler(source).r;
      this.#compiledRoots.set(source, root);
    }
    return root;
  }

  /** es-MX -> es -> default locale (and its parents) */
  #chainFor(locale: string): string[] {
    let chain = this.#chains.get(locale);
    if (!chain) {
      chain = [];
      for (const start of [locale, this.#defaultLocale]) {
        let id = start;
        while (id) {
          if (!chain.includes(id)) chain.push(id);
          const cut = id.lastIndexOf("-");
          id = cut > 0 ? id.slice(0, cut) : "";
        }
      }
      this.#chains.set(locale, chain);
    }
    return chain;
  }

  /**
   * function to get a translation from a key and format params
   * @param key:string,
   * @param params: { locale, values }
   * @returns {string}
   */
  get(
    key: LocaleKeys<T>,
    params: { locale?: string; values?: IFormatParam } = {}
  ): string {
    const path = key as string;
    const locale = params.locale ?? this.#locale;
    const values = params.values;
    const locales = this.#localesGetter();
    const chain = this.#chainFor(locale);
    const cut = path.lastIndexOf(".");
    const contextKey = cut === -1 ? path : path.slice(cut + 1);
    let found = false;

    for (let i = 0; i < chain.length; i++) {
      const source = locales[chain[i]];
      if (source === undefined) continue;
      found = true;
      const node = findNode(this.#rootOf(source), path);
      if (node === undefined) continue;
      const resolved = resolveNode(
        node,
        values,
        { locale: chain[i], strict: this.#strict, formats: this.#formats },
        contextKey
      );
      if (resolved !== undefined) {
        return resolved;
      }
    }

    if (this.#missing) {
      const replacement = this.#missing(path, locale);
      if (typeof replacement === "string") return replacement;
    }
    if (isDevelopmentMode()) {
      if (found) {
        console.warn(
          `the key ${path} is not defined in locales, this warning is shown only in development mode`
        );
      } else {
        console.error(`the locale ${locale} is not defined in locales`);
      }
    }
    return "";
  }

  /**
   * Shorthand for `get` that can be passed around without losing `this`.
   * `t("cart.items", { count: 3 })`
   */
  t = (key: LocaleKeys<T>, values?: IFormatParam, locale?: string): string =>
    this.get(key, { values, locale });
}
