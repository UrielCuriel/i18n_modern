/**
 * Compiled message format and its interpreter.
 *
 * This module has no parser: it only knows how to run messages that were
 * already compiled (see ./compiler.ts). Everything here is plain data
 * (strings, arrays, objects) so a compiled locale can be serialized to JSON
 * or inlined by a bundler at build time.
 */

/**
 * A piece of text: a literal string, a `[name]` placeholder, or a
 * placeholder with a format such as `[price:currency:USD]`.
 */
export type CSegment =
  | string
  | [name: string]
  | [name: string, format: string, argument?: string];

/** A custom format: receives the value, the locale and the optional argument. */
export type ValueFormatter = (
  value: unknown,
  locale: string,
  argument?: string
) => string;

/** A message without placeholders is kept as a plain string. */
export type CText = string | CSegment[];

/** Compact expression tree for conditional keys. */
export type CExpr =
  | ["l", string | number | boolean]
  | ["v", string]
  | [CExprOperator, CExpr, CExpr];

export type CExprOperator =
  | "=="
  | "==="
  | "!="
  | "!=="
  | ">"
  | ">="
  | "<"
  | "<="
  | "&&"
  | "||";

/** An object node: a namespace and/or a set of alternatives. */
export interface CObject {
  /** children by their original key */
  k: Record<string, CNode>;
  /** parsed expression for every child whose key is a condition */
  e?: Record<string, CExpr>;
}

export type CNode = CText | CObject;

/** A whole locale, ready to be used without parsing anything. */
export interface CompiledLocale {
  $i18n: 1;
  r: CObject;
}

export type Values = Record<string, unknown>;

const hasOwn = (obj: object, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(obj, key);

export function isCompiledLocale(value: unknown): value is CompiledLocale {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as CompiledLocale).$i18n === 1
  );
}

function isText(node: CNode | undefined): node is CText {
  return typeof node === "string" || Array.isArray(node);
}

/**
 * Splits "Hello [name]" into ["Hello ", ["name"]].
 * Returns the string untouched when it has no placeholders.
 */
/** name:format or name:format:argument */
const FORMATTED = /^([\w$]+):([\w-]+)(?::(.+))?$/;

export function compileText(text: string): CText {
  if (!text.includes("[")) {
    return text;
  }
  const segments: CSegment[] = [];
  const pattern = /\[(.*?)\]/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) {
      segments.push(text.slice(last, match.index));
    }
    const parts = FORMATTED.exec(match[1]);
    segments.push(
      parts
        ? parts[3] === undefined
          ? [parts[1], parts[2]]
          : [parts[1], parts[2], parts[3]]
        : [match[1]]
    );
    last = pattern.lastIndex;
  }
  if (segments.length === 0) {
    return text;
  }
  if (last < text.length) {
    segments.push(text.slice(last));
  }
  return segments;
}

const intlCache = new Map<string, (value: any) => string>();

function intlFormatter(
  locale: string,
  format: string,
  argument: string | undefined
): ((value: any) => string) | null {
  const id = `${locale}|${format}|${argument ?? ""}`;
  let formatter = intlCache.get(id);
  if (formatter !== undefined) return formatter;

  const number = (options: Intl.NumberFormatOptions) => {
    const intl = new Intl.NumberFormat(locale, options);
    return (value: any) => {
      const n = typeof value === "bigint" ? value : Number(value);
      return typeof n === "number" && Number.isNaN(n)
        ? String(value)
        : intl.format(n);
    };
  };
  const date = (options: Intl.DateTimeFormatOptions) => {
    const intl = new Intl.DateTimeFormat(locale, options);
    return (value: any) => {
      const d = value instanceof Date ? value : new Date(value);
      return Number.isNaN(d.getTime()) ? String(value) : intl.format(d);
    };
  };
  const style = (argument ?? "medium") as "short" | "medium" | "long" | "full";

  try {
    switch (format) {
      case "number":
        formatter = number({});
        break;
      case "integer":
        formatter = number({ maximumFractionDigits: 0 });
        break;
      case "percent":
        formatter = number({ style: "percent" });
        break;
      case "compact":
        formatter = number({ notation: "compact" });
        break;
      case "currency":
        formatter = number({ style: "currency", currency: argument ?? "USD" });
        break;
      case "date":
        formatter = date({ dateStyle: style });
        break;
      case "time":
        formatter = date({ timeStyle: argument ? style : "short" });
        break;
      case "datetime":
        formatter = date({ dateStyle: style, timeStyle: "short" });
        break;
      default:
        return null;
    }
  } catch {
    // unknown locale, currency or style: show the value as it is
    formatter = String;
  }
  intlCache.set(id, formatter);
  return formatter;
}

function formatValue(
  value: unknown,
  segment: Exclude<CSegment, string>,
  options: FormatOptions | undefined
): string {
  const locale = options ? options.locale : "en";
  const format = segment[1];
  if (format === undefined) {
    return value instanceof Date
      ? intlFormatter(locale, "date", undefined)!(value)
      : String(value);
  }
  const custom = options && options.formats && options.formats[format];
  if (custom) {
    return custom(value, locale, segment[2]);
  }
  const builtIn = intlFormatter(locale, format, segment[2]);
  return builtIn ? builtIn(value) : String(value);
}

export interface FormatOptions {
  /** locale used by the Intl based formats */
  locale: string;
  /** custom formats, by the name used in `[value:name]` */
  formats?: Record<string, ValueFormatter>;
}

export function formatText(
  text: CText,
  values?: Values,
  options?: FormatOptions
): string {
  if (typeof text === "string") {
    return text;
  }
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const segment = text[i];
    if (typeof segment === "string") {
      out += segment;
      continue;
    }
    const name = segment[0];
    const value = values && hasOwn(values, name) ? values[name] : undefined;
    out +=
      value === undefined || value === null
        ? `[${segment.join(":")}]`
        : formatValue(value, segment, options);
  }
  return out;
}

export function evalExpr(expr: CExpr, values: Values): unknown {
  const op = expr[0];
  if (op === "l") {
    return expr[1];
  }
  if (op === "v") {
    const name = expr[1] as string;
    return hasOwn(values, name) ? values[name] : undefined;
  }
  const left: any = evalExpr(expr[1] as CExpr, values);
  if (op === "&&") {
    return left ? evalExpr(expr[2] as CExpr, values) : false;
  }
  if (op === "||") {
    return left ? true : evalExpr(expr[2] as CExpr, values);
  }
  const right: any = evalExpr(expr[2] as CExpr, values);
  switch (op) {
    case "===":
      return left === right;
    case "!==":
      return left !== right;
    case "==":
      // loose comparison is part of the key syntax
      return left == right;
    case "!=":
      return left != right;
    case ">":
      return left > right;
    case ">=":
      return left >= right;
    case "<":
      return left < right;
    case "<=":
      return left <= right;
    default:
      return false;
  }
}

const PLURAL_PREFIX = "plural:";
const pluralRules = new Map<string, Intl.PluralRules | null>();

function pluralCategory(locale: string, n: number): string | undefined {
  let rules = pluralRules.get(locale);
  if (rules === undefined) {
    try {
      rules = new Intl.PluralRules(locale);
    } catch {
      rules = null;
    }
    pluralRules.set(locale, rules);
  }
  return rules ? rules.select(n) : undefined;
}

const keyCache = new WeakMap<CObject, string[]>();

export interface ResolveOptions extends FormatOptions {
  /**
   * When true a static key only matches the value of the variable in
   * context, never "any value that happens to be equal to the key".
   */
  strict: boolean;
}

/**
 * Picks the right alternative of a node and formats it.
 *
 * `contextKey` is the name of the variable the node is about: the last
 * segment of the requested path, or the variable-name key we just walked
 * through (`gender: { male: ... }`).
 */
export function resolveNode(
  node: CNode | undefined,
  values: Values | undefined,
  options: ResolveOptions,
  contextKey?: string,
  fallback?: CText
): string | undefined {
  if (node === undefined) {
    return fallback === undefined
      ? undefined
      : formatText(fallback, values, options);
  }
  if (isText(node)) {
    return formatText(node, values, options);
  }

  const children = node.k;
  const own = hasOwn(children, "default") ? children.default : undefined;
  const nextFallback = isText(own) ? own : fallback;

  if (values) {
    // 1. static key equal to the value of the variable in context
    if (contextKey !== undefined && hasOwn(values, contextKey)) {
      const contextValue = values[contextKey];
      if (contextValue !== undefined && contextValue !== null) {
        const staticKey = String(contextValue);
        if (staticKey !== "default" && hasOwn(children, staticKey)) {
          return resolveNode(
            children[staticKey],
            values,
            options,
            undefined,
            nextFallback
          );
        }
      }
    }

    // 2. legacy: static key equal to any provided value
    if (!options.strict) {
      for (const name in values) {
        const value = values[name];
        if (value === undefined || value === null) continue;
        const staticKey = String(value);
        if (staticKey !== "default" && hasOwn(children, staticKey)) {
          return resolveNode(
            children[staticKey],
            values,
            options,
            undefined,
            nextFallback
          );
        }
      }
    }

    // 3. conditions, plural categories and variable-name keys, in order
    const expressions = node.e;
    let keys = keyCache.get(node);
    if (!keys) {
      keys = Object.keys(children).filter((key) => key !== "default");
      keyCache.set(node, keys);
    }
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];

      const expr = expressions && expressions[key];
      if (expr) {
        if (evalExpr(expr, values)) {
          return resolveNode(
            children[key],
            values,
            options,
            undefined,
            nextFallback
          );
        }
        continue;
      }

      if (key.startsWith(PLURAL_PREFIX)) {
        const n = contextKey === undefined ? undefined : values[contextKey];
        if (
          typeof n === "number" &&
          pluralCategory(options.locale, n) === key.slice(PLURAL_PREFIX.length)
        ) {
          return resolveNode(
            children[key],
            values,
            options,
            undefined,
            nextFallback
          );
        }
        continue;
      }

      // a key named after a provided variable: walk in, keeping it as context
      if (hasOwn(values, key)) {
        return resolveNode(children[key], values, options, key, nextFallback);
      }
    }
  }

  return nextFallback === undefined
    ? undefined
    : formatText(nextFallback, values, options);
}

const pathCache = new WeakMap<CObject, Map<string, CNode | null>>();

/** Finds the node for a dot separated path, remembering the answer. */
export function findNode(root: CObject, path: string): CNode | undefined {
  let paths = pathCache.get(root);
  if (!paths) {
    paths = new Map();
    pathCache.set(root, paths);
  }
  const cached = paths.get(path);
  if (cached !== undefined) {
    return cached === null ? undefined : cached;
  }

  let node: CNode | undefined = root;
  const parts = path.includes(".") ? path.split(".") : [path];
  for (let i = 0; i < parts.length; i++) {
    if (node === undefined || isText(node) || !hasOwn(node.k, parts[i])) {
      node = undefined;
      break;
    }
    node = node.k[parts[i]];
  }
  paths.set(path, node === undefined ? null : node);
  return node;
}

/** Merges two compiled trees; `b` wins on conflicts. Inputs are not mutated. */
export function mergeCompiled(a: CObject, b: CObject): CObject {
  const k: Record<string, CNode> = { ...a.k };
  for (const key of Object.keys(b.k)) {
    const left = k[key];
    const right = b.k[key];
    k[key] =
      left !== undefined && !isText(left) && !isText(right)
        ? mergeCompiled(left, right)
        : right;
  }
  const merged: CObject = { k };
  if (a.e || b.e) {
    merged.e = { ...a.e, ...b.e };
  }
  return merged;
}
