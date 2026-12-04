# i18n Modern

Module to use localization in your project both backend with node js and frontend with any framework

## Table of content

1 [Installation](#introduction)

2 [Use](#use)

2.1 [Module Instance](#instance)

2.2 [Add a new locale](#add_locale)

2.3 [How to work the module](#work)

2.4 [Get a locale value](#get_locale_value)

2.5 [Framework Integration (Vue, Svelte, etc.)](#framework-integration)

3 [Version 3 features](#v3)

4 [Breaking Changes](#breaking-changes)

## Development

This project now uses the [Bun](https://bun.sh/) toolchain for local development. To get started:

```bash
bun install
bun run build
bun test
```

These commands install dependencies, compile the TypeScript sources, and execute the automated test suite respectively.

## how to install <a id="introduction"></a>

```console
npm install i18n_modern
```

## how to use <a id="use"></a>

the module can have several languages, to load it you can use any of the following methods

### module instance <a id="instance"></a>

**New Configuration-based API** (Recommended)

```typescript
import { I18nModern } from "i18n_modern";

// Loading locale from object
const i18n = new I18nModern({
  defaultLocale: "en-US",
  locales: en, // object to load locale
});

// Loading locale from URL
const i18n = new I18nModern({
  defaultLocale: "en-US",
  locales: "http://localhost:3000/en.json", // url to load the json locale
});
```

**Legacy API** (Still supported for backward compatibility)

loading locale from url

```typescript
import { I18nModern } from "i18n_modern";

const i18n = new I18nModern(
  "en-US", // default locale id
  "http://localhost:3000/en.json" // url to load the json locale
);
```

loading locale from object

```typescript
import { I18nModern } from "i18n_modern";
import en from "./locales/en";

const i18n = new I18nModern(
  "en-US", // default locale id
  en // object to load locale
);
```

### add locale <a id="add_locale"></a>

to add a locale after instantiating the module, either of these two functions must be used

if it is going to be loaded from a url:

```typescript
...
i18n.loadFromUrl("http://localhost:3000/en.json", "en-US");
```

if it is going to be loaded from a object:

```typescript
...
i18n.loadFromValue(en, "en-US");
```

### how to work the module <a id="work"></a>

this library has two peculiarities, the first is that it uses dot keys for example `'home.section1.tittle'` this corresponds to the following structure of a json

```json
{
  "home": {
    "section1": {
      "tittle": "Home Section 1"
    }
  }
}
```

and the second is that locales can have keys assertions for example

```json
{
  "notificationsCount": {
    "0": "You have no notifications",
    "1": "You have one notification",
    "[notificationsCount] >= 2 && [notificationsCount] <= 10": "You have [notificationsCount] notifications",
    "[notificationsCount] > 10": "You have many notifications"
  }
}
```

to use the substitution of variables both in the key and in the values are placed between brackets `[]`

### getting a locale value <a id="get_locale_value"></a>

the module have a `get` method that can be used to get a locale value, the method takes two parameters, the first is a key and the second is the options object that include the locale id as `locale` and de data to be used as `values`

`locales/en.json`

```json
{
  "notificationsCount": {
    "0": "You have no notifications",
    "1": "You have one notification",
    "[notificationsCount] >= 2 && [notificationsCount] <= 10": "You have [notificationsCount] notifications",
    "[notificationsCount] > 10": "You have many notifications"
  }
}
```

`app.ts`

```typescript
import { I18nModern } from "i18n_modern";
import en from "./locales/en";

const i18n = new I18nModern(
  "en-US", // default locale id
  en // object to load locale
);

const notificationsCount = i18n.get("notificationsCount", {
  locale: "en-US",
  values: {
    notificationsCount: 10,
  },
});
// notificationsCount: You have many notifications
```

### Framework Integration (Vue, Svelte, etc.) <a id="framework-integration"></a>

`i18n_modern` is framework-agnostic and can integrate with reactive systems from Vue, Svelte, Solid.js, and other frameworks by providing custom getter/setter functions for the locales storage.

#### Vue 3 Integration (Composition API)

```typescript
import { ref } from "vue";
import { I18nModern } from "i18n_modern";
import type { ILocales } from "i18n_modern";

// Create a reactive ref for locales
const locales = ref<ILocales>({});

// Initialize i18n with custom getter/setter
const i18n = new I18nModern({
  defaultLocale: "en-US",
  locales: {
    get: () => locales.value,
    set: (newLocales) => {
      locales.value = newLocales;
    },
  },
});

// Load locales - this will update the reactive ref
i18n.loadFromValue(en, "en-US");

// Now locales.value is reactive and any changes will trigger Vue's reactivity
```

#### Svelte Integration

```typescript
import { writable } from "svelte/store";
import { I18nModern } from "i18n_modern";
import type { ILocales } from "i18n_modern";

// Create a writable store for locales
const locales = writable<ILocales>({});

// Initialize i18n with custom getter/setter
const i18n = new I18nModern({
  defaultLocale: "en-US",
  locales: {
    get: () => {
      let value: ILocales = {};
      locales.subscribe((v) => (value = v))();
      return value;
    },
    set: (newLocales) => {
      locales.set(newLocales);
    },
  },
});

// Load locales - this will update the store
i18n.loadFromValue(en, "en-US");
```

#### Solid.js Integration

```typescript
import { createSignal } from "solid-js";
import { I18nModern } from "i18n_modern";
import type { ILocales } from "i18n_modern";

// Create a signal for locales
const [locales, setLocales] = createSignal<ILocales>({});

// Initialize i18n with custom getter/setter
const i18n = new I18nModern({
  defaultLocale: "en-US",
  locales: {
    get: () => locales(),
    set: (newLocales) => {
      setLocales(newLocales);
    },
  },
});

// Load locales - this will update the signal
i18n.loadFromValue(en, "en-US");
```

#### Plain JavaScript (No Framework)

For applications that don't use a reactive framework, you can simply pass a plain object:

```typescript
import { I18nModern } from "i18n_modern";

const i18n = new I18nModern({
  defaultLocale: "en-US",
  locales: {}, // Plain object
});

// Or use the legacy API
const i18n = new I18nModern("en-US", en);
```

## Version 3 features <a id="v3"></a>

### Current locale, on-demand loading and subscriptions

```typescript
import { I18nModern, matchLocale } from "i18n_modern";
import en from "./locales/en.json";

const available = ["en", "es", "pt-BR"];

const i18n = new I18nModern({
  defaultLocale: "en",
  locales: en,
  // any async source: dynamic import, fetch, a file, an RPC call...
  loader: (locale) => import(`./locales/${locale}.json`),
});

// "es-MX" -> "es", "pt" -> "pt-BR", nothing matches -> "en"
await i18n.setLocale(matchLocale(navigator.languages, available, "en"));

i18n.t("home.greetings", { name: "Uriel" }); // uses the current locale

// re-render when the locale or the loaded translations change
const unsubscribe = i18n.subscribe(() => render());
```

Bindings are included for React, Vue 3 and Svelte-style stores. The frameworks are optional peer dependencies and are never bundled.

```typescript
// React: re-renders the component on changes
import { useI18n } from "i18n_modern/react";
const { t, locale, setLocale } = useI18n(i18n);

// Vue 3: `t` and `locale` are reactive in templates and computed values
import { useI18n } from "i18n_modern/vue";
const { t, locale, setLocale } = useI18n(i18n);

// Svelte or anything that understands the store contract
import { toStore } from "i18n_modern/store";
const i18n$ = toStore(i18n); // {$i18n$.t("home.title")}
```

For anything else, `i18n.subscribe(listener)` plus `i18n.revision` (a number that grows on every change) is enough to build a binding.

Loading the same locale more than once adds to what is already there, so a locale can be split by screen and loaded when the screen opens.

### Fallback chain

A key is looked up in the requested locale, then in its parent languages, then in the default locale: `es-MX → es → en`. The order in which locales are loaded does not matter. Use `missing: (key, locale) => string | void` in the configuration to report or replace keys with no translation.

### Conditions

Conditional keys are parsed once and evaluated against the values, so string and boolean comparisons work as written. Strings must be quoted:

```json
{
  "status": {
    "[status] == 'active'": "Your account is active",
    "[age] >= 18 && [verified] == true": "Verified adult",
    "default": "Unknown"
  }
}
```

### Plurals

Keys named `plural:<category>` use `Intl.PluralRules` of the locale, applied to the variable the key is about (the last segment of the key, or a variable-name key above it):

```json
{
  "files": {
    "0": "No files",
    "plural:one": "[files] file",
    "plural:other": "[files] files"
  }
}
```

```typescript
i18n.get("files", { values: { files: 3 } }); // "3 files"
```

Categories are `zero`, `one`, `two`, `few`, `many` and `other`, as each language needs them.

### Number and date formats

A placeholder can name a format, which uses `Intl` with the locale of the message:

```json
{
  "total": "Total: [amount:currency:USD]",
  "views": "[n:number] views ([n:compact])",
  "progress": "[ratio:percent] done",
  "due": "Due on [when:date:long]"
}
```

| Format                                                                      | Example output (en-US)            |
| --------------------------------------------------------------------------- | --------------------------------- |
| `number`, `integer`, `compact`, `percent`                                   | `1,234.5`, `1,235`, `1.2K`, `25%` |
| `currency:<code>`                                                           | `$1,234.50`                       |
| `date`, `time`, `datetime` (optional `:short`, `:medium`, `:long`, `:full`) | `Mar 5, 2026`                     |

A `Date` value without a format is shown as `date`. Add your own with `formats` in the configuration; they take precedence over the built-in ones:

```typescript
new I18nModern({
  defaultLocale: "en",
  formats: { upper: (value, locale, argument) => String(value).toUpperCase() },
}); // "[name:upper]"
```

### Strict static keys

By default a static key such as `male` matches when _any_ value equals it, which is how previous versions worked. With `strict: true` it only matches the variable in context, so `{ name: "male" }` can never select the `male` branch by accident. Recommended for new projects.

### Typed keys

```typescript
import en from "./locales/en";

const i18n = new I18nModern<typeof en>({ defaultLocale: "en", locales: en });
i18n.get("home.title"); // autocompleted
i18n.get("home.nope"); // compile error
```

### Precompiled locales and the runtime build

`i18n_modern/runtime` is the same class without the tokenizer and parser (about 3 KB gzip instead of 4.5 KB). It only accepts locales compiled ahead of time, which also removes the parsing work from startup. There are three ways to compile:

```bash
# CLI: a file or a directory of <locale>.json files
bunx i18n-modern compile ./locales ./locales-compiled
```

```typescript
// Bun macro: compiled while bundling with `bun build`, nothing to generate
import { locales } from "i18n_modern/macro" with { type: "macro" };
const all = locales("./locales"); // { en: {...}, es: {...} } inlined
```

```typescript
// API
import { compileLocale } from "i18n_modern";
import { compileFile, compileDirectory, fileLoader } from "i18n_modern/fs";
```

```typescript
import { I18nModern } from "i18n_modern/runtime";
import en from "./locales-compiled/en.json";

const i18n = new I18nModern({ defaultLocale: "en", locales: en });
```

Compiled and raw locales can be mixed in the full build; `loadFromValue`, `loadFromUrl` and `loader` accept both.

### Desktop apps (Electrobun)

A suggested layout, not covered by this package's tests:

- Compile the locales as a build step (`i18n-modern compile src/locales build/locales`) and ship them with the app. In the main process read them from disk with `fileLoader(dir)` from `i18n_modern/fs`; for the views either copy them with `build.copy` and load them from `views://...` with `loadFromUrl`, or import the compiled JSON so it is bundled.
- Use `i18n_modern/runtime` in the views.
- Keep the chosen locale in the main process (it also owns native menus and the saved preference) and tell the views through your typed RPC: a `getLocale` request when a view starts and a `localeChanged` message when it changes, each ending in `i18n.setLocale(locale)`.

### Server rendering (TanStack Start, React)

The [documentation site](https://github.com/UrielCuriel/i18n_modern-site) is built this way. Four rules keep the text, the URL and the server render in agreement:

- Create one instance per request, never a module-level one, so requests do not share state. In TanStack Start that means creating it in `getRouter()` and passing it in the router `context`.
- Let the URL own the locale: read it from the path in components and pass it to `t(key, values, locale)`.
- In a route's `beforeLoad`, only load the language (`i18n.load(locale)`). Do not call `setLocale` there: the router also runs `beforeLoad` when it preloads a link, so hovering a link to another language would change the text of the current page.
- Send the names of the loaded languages with the page and load them in the browser before hydration. The browser does not run `beforeLoad` again for a server-rendered page, so without this a page rendered in Spanish hydrates in the default locale and React reports a hydration error.

```tsx
export function getRouter() {
  const i18n = new I18nModern<typeof en>({
    defaultLocale: "en",
    locales: en,
    loader: (locale) => import(`./locales/${locale}.ts`),
  });

  return createRouter({
    routeTree,
    context: { i18n },
    dehydrate: () => ({ locales: i18n.availableLocales }),
    hydrate: async (data: { locales: string[] }) => {
      await Promise.all(
        data.locales.map((id) => i18n.hasLocale(id) || i18n.load(id))
      );
    },
  });
}

// a hook for components
export function useI18n() {
  const i18n = useRouter().options.context.i18n;
  const locale = useParams({ strict: false }).locale ?? "en";
  // re-renders the component when a language finishes loading
  const { t } = useBinding(i18n); // useI18n from "i18n_modern/react"
  return {
    locale,
    t: (key: LocaleKeys<typeof en>, values?: IFormatParam) =>
      t(key, values, locale),
  };
}
```

## Breaking Changes <a id="breaking-changes"></a>

### Version 3.0.0

- Fallback is resolved when a key is read (`es-MX → es → default`) instead of copying the default locale into every locale when it is loaded. A locale object that has no matching branch for the given values now falls back to the default locale as a whole.
- `loadFromValue` / `loadFromUrl` on a locale that is already loaded add to it instead of replacing it.
- Conditions are evaluated against the values instead of against text with the values pasted in: `"[status] == 'active'"` and `"[verified] == true"` now match, and an unquoted word (`"[status] == active"`) no longer matches everything. `===` compares the real types of the values (`"1" === 1` is false).
- The translation cache and `I18nModern.MAX_CACHE_SIZE` are gone; nothing is stale after loading translations.
- The package is ESM only and declares `exports`: import from `i18n_modern`, `i18n_modern/runtime`, `i18n_modern/fs` or `i18n_modern/macro`.
- `get()` uses the current locale (`setLocale`) when no `locale` is given; it starts as the default locale.
- A `Date` value is shown as a localized date instead of `Date.prototype.toString()`, and placeholders shaped like `[name:format]` are now formats.

### Version 2.0.0

The main class has been renamed from `i18nModern` to `I18nModern` to follow TypeScript/JavaScript PascalCase convention for classes.

**Migration Required:** Update all imports and instantiations from `new i18nModern()` to `new I18nModern()`.
