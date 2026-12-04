import type { CompiledLocale, ValueFormatter } from "./compiled";

/**
 * Operators allowed in conditional expressions
 */
export type ConditionalOperator =
  | "=="
  | "==="
  | "!="
  | "!=="
  | ">"
  | ">="
  | "<"
  | "<=";

/**
 * Logical operators for combining conditions
 */
export type LogicalOperator = "&&" | "||";

/**
 * Pattern for conditional keys with expressions like:
 * - "[count] > 5"
 * - "[status] === 'active'"
 * - "[n] >= 2 && [n] <= 10"
 * The pattern matches: [variable] operator value [&& || [variable] operator value]*
 */
export type ConditionalKey = `[${string}]${string}`;

/**
 * Static keys for direct value matching (e.g., "0", "1", "male", "female")
 */
export type StaticKey = string | number;

/**
 * Reserved key for default fallback value
 */
export type DefaultKey = "default";

/**
 * Translation object with conditional expressions and/or static values
 * Examples:
 * {
 *   "0": "No items",
 *   "1": "One item",
 *   "[count] > 1": "[count] items",
 *   "default": "Items"
 * }
 */
export type TranslationObject = {
  [K in DefaultKey]?: string;
} & {
  [key: ConditionalKey | StaticKey]: TranslationValue | undefined;
};

/**
 * Represents a translation value which can be:
 * - A simple string
 * - An object with conditional keys (expressions like "[count] > 5")
 * - An object with static keys (like "0", "1", "2")
 * - A nested structure with more translations
 */
export type TranslationValue = string | TranslationObject;

/**
 * Represents the locales structure where:
 * - Keys are dot-separated paths (e.g., "home.section1.title")
 * - Values can be nested objects or translation values
 */
export type ILocales = {
  [key: string]: TranslationValue | ILocales;
};

export interface IFormatParam {
  [x: string]: string | number | boolean | Date;
}

/** A locale as written by hand, or the output of the compiler. */
export type LocaleSource = ILocales | CompiledLocale;

export interface ILocalesAccessor {
  get: () => Record<string, LocaleSource> | ILocales;
  set: (value: any) => void;
}

/**
 * Brings the translations of one locale from wherever they live: a dynamic
 * import, a fetch, a file on disk, an RPC call to another process...
 */
export type LocaleLoader = (
  locale: string
) =>
  | LocaleSource
  | { default: LocaleSource }
  | Promise<LocaleSource | { default: LocaleSource }>;

export interface I18nModernConfig {
  defaultLocale: string;
  /** locale used by `get()` when none is given; defaults to `defaultLocale` */
  locale?: string;
  /** translations of the default locale, a URL to fetch them, or a store */
  locales?: LocaleSource | string | ILocalesAccessor;
  /** used by `load()` and `setLocale()` to bring locales on demand */
  loader?: LocaleLoader;
  /**
   * Static keys only match the variable in context (the last segment of the
   * key, or the variable-name key that was walked through) instead of any
   * provided value. Recommended for new projects.
   */
  strict?: boolean;
  /**
   * Custom formats for placeholders: `{ upper: (v) => String(v).toUpperCase() }`
   * is used by `[name:upper]`. They take precedence over the built-in ones.
   */
  formats?: Record<string, ValueFormatter>;
  /** called when a key has no translation; return a string to use it */
  missing?: (key: string, locale: string) => string | void;
}

type Paths<T> = T extends string
  ? never
  : {
      [K in keyof T & string]: T[K] extends string
        ? K
        : K | `${K}.${Paths<T[K]>}`;
    }[keyof T & string];

/**
 * Every dot separated key of a locale object, for autocompletion:
 * `new I18nModern<typeof en>(...)`. Untyped instances accept any string.
 */
export type LocaleKeys<T> = string extends keyof T ? string : Paths<T>;
