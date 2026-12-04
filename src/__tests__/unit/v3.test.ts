import { describe, expect, it } from "bun:test";
import { I18nModern, compileLocale, matchLocale } from "../../index";
import { I18nModern as RuntimeI18n } from "../../runtime";
import { en } from "../fixtures/en";

describe("conditions are evaluated against the values, not substituted text", () => {
  const i18n = new I18nModern({
    defaultLocale: "en",
    locales: {
      status: {
        "[status] == 'active'": "Active",
        "[status] === 'information'": "Info",
        default: "Unknown",
      },
      access: {
        "[age] >= 18 && [verified] == true": "Verified adult",
        "[age] >= 18 && [verified] == false": "Unverified adult",
        default: "Minor",
      },
      role: {
        "[role] == 'admin' || [role] == 'moderator'": "Staff",
        default: "Guest",
      },
      unquoted: { "[status] == active": "A", default: "D" },
      broken: { "[n] >> 3": "never", default: "fallback" },
    },
  });

  it("compares strings written with quotes", () => {
    expect(i18n.get("status", { values: { status: "active" } })).toBe("Active");
    expect(i18n.get("status", { values: { status: "banned" } })).toBe(
      "Unknown"
    );
  });

  it("accepts values that contain reserved words", () => {
    expect(i18n.get("status", { values: { status: "information" } })).toBe(
      "Info"
    );
  });

  it("compares booleans", () => {
    expect(i18n.get("access", { values: { age: 20, verified: true } })).toBe(
      "Verified adult"
    );
    expect(i18n.get("access", { values: { age: 20, verified: false } })).toBe(
      "Unverified adult"
    );
    expect(i18n.get("access", { values: { age: 10, verified: true } })).toBe(
      "Minor"
    );
  });

  it("supports ||", () => {
    expect(i18n.get("role", { values: { role: "moderator" } })).toBe("Staff");
    expect(i18n.get("role", { values: { role: "user" } })).toBe("Guest");
  });

  it("does not match an unquoted word against any value", () => {
    expect(i18n.get("unquoted", { values: { status: "banned" } })).toBe("D");
  });

  it("treats an invalid condition as false", () => {
    expect(i18n.get("broken", { values: { n: 5 } })).toBe("fallback");
  });
});

describe("static keys", () => {
  const locales = {
    greet: { male: "Mr [name]", default: "Hi [name]" },
    profile: {
      gender: { male: "Mr [name]", female: "Ms [name]" },
      default: "Hi [name]",
    },
  };

  it("prefers the variable that was walked through over any other value", () => {
    const i18n = new I18nModern({ defaultLocale: "en", locales });
    expect(
      i18n.get("profile", { values: { name: "female", gender: "male" } })
    ).toBe("Mr female");
  });

  it("strict mode ignores values of unrelated variables", () => {
    const loose = new I18nModern({ defaultLocale: "en", locales });
    const strict = new I18nModern({
      defaultLocale: "en",
      locales,
      strict: true,
    });
    expect(loose.get("greet", { values: { name: "male" } })).toBe("Mr male");
    expect(strict.get("greet", { values: { name: "male" } })).toBe("Hi male");
    expect(
      strict.get("profile", { values: { name: "Ana", gender: "female" } })
    ).toBe("Ms Ana");
  });

  it("ignores keys inherited from Object.prototype", () => {
    const i18n = new I18nModern({ defaultLocale: "en", locales });
    expect(i18n.get("greet", { values: { name: "constructor" } })).toBe(
      "Hi constructor"
    );
    expect(i18n.get("toString")).toBe("");
  });
});

describe("plural categories", () => {
  const i18n = new I18nModern({
    defaultLocale: "en",
    locales: {
      files: {
        "0": "No files",
        "plural:one": "[files] file",
        "plural:other": "[files] files",
      },
      cart: {
        count: { "plural:one": "One item", "plural:other": "[count] items" },
      },
    },
  });
  i18n.loadFromValue(
    {
      files: {
        "plural:one": "[files] файл",
        "plural:few": "[files] файла",
        "plural:many": "[files] файлов",
      },
    },
    "ru"
  );

  it("uses Intl.PluralRules of the locale", () => {
    expect(i18n.get("files", { values: { files: 0 } })).toBe("No files");
    expect(i18n.get("files", { values: { files: 1 } })).toBe("1 file");
    expect(i18n.get("files", { values: { files: 7 } })).toBe("7 files");
    expect(i18n.get("files", { locale: "ru", values: { files: 1 } })).toBe(
      "1 файл"
    );
    expect(i18n.get("files", { locale: "ru", values: { files: 3 } })).toBe(
      "3 файла"
    );
    expect(i18n.get("files", { locale: "ru", values: { files: 5 } })).toBe(
      "5 файлов"
    );
    expect(i18n.get("files", { locale: "ru", values: { files: 21 } })).toBe(
      "21 файл"
    );
  });

  it("works under a variable-name key", () => {
    expect(i18n.get("cart", { values: { count: 1 } })).toBe("One item");
    expect(i18n.get("cart", { values: { count: 4 } })).toBe("4 items");
  });
});

describe("fallback chain", () => {
  it("does not depend on the order locales are loaded", () => {
    const i18n = new I18nModern({ defaultLocale: "en" });
    i18n.loadFromValue({ a: "ES a" }, "es");
    i18n.loadFromValue({ a: "EN a", b: "EN b" }, "en");
    expect(i18n.get("a", { locale: "es" })).toBe("ES a");
    expect(i18n.get("b", { locale: "es" })).toBe("EN b");
  });

  it("goes through the parent language before the default locale", () => {
    const i18n = new I18nModern({
      defaultLocale: "en",
      locales: { a: "EN a", c: "EN c" },
    });
    i18n.loadFromValue({ a: "ES a", b: "ES b" }, "es");
    i18n.loadFromValue({ a: "MX a" }, "es-MX");
    expect(i18n.get("a", { locale: "es-MX" })).toBe("MX a");
    expect(i18n.get("b", { locale: "es-MX" })).toBe("ES b");
    expect(i18n.get("c", { locale: "es-MX" })).toBe("EN c");
    expect(i18n.get("a", { locale: "es-AR" })).toBe("ES a");
  });

  it("calls `missing` when nothing matches", () => {
    const seen: string[] = [];
    const i18n = new I18nModern({
      defaultLocale: "en",
      locales: { a: "A" },
      missing: (key, locale) => {
        seen.push(`${locale}:${key}`);
        return `?${key}`;
      },
    });
    expect(i18n.get("nope", { locale: "fr" })).toBe("?nope");
    expect(seen).toEqual(["fr:nope"]);
  });
});

describe("loading", () => {
  it("sees translations loaded after a key was read", () => {
    const i18n = new I18nModern({
      defaultLocale: "en",
      locales: { hello: "Hello" },
    });
    expect(i18n.get("hello")).toBe("Hello");
    i18n.loadFromValue({ hello: "Hello v2" }, "en");
    expect(i18n.get("hello")).toBe("Hello v2");
  });

  it("adds to a locale that is already loaded", () => {
    const i18n = new I18nModern({
      defaultLocale: "en",
      locales: { home: { title: "Home" } },
    });
    i18n.loadFromValue(
      { home: { subtitle: "Welcome" }, settings: { title: "Settings" } },
      "en"
    );
    expect(i18n.get("home.title")).toBe("Home");
    expect(i18n.get("home.subtitle")).toBe("Welcome");
    expect(i18n.get("settings.title")).toBe("Settings");
  });

  it("loads on demand with a loader and shares concurrent requests", async () => {
    let calls = 0;
    const i18n = new I18nModern({
      defaultLocale: "en",
      locales: { hello: "Hello" },
      loader: async (locale) => {
        calls++;
        return { default: { hello: `Hola (${locale})` } };
      },
    });
    await Promise.all([i18n.load("es"), i18n.load("es")]);
    expect(calls).toBe(1);
    await i18n.setLocale("es");
    expect(calls).toBe(1);
    expect(i18n.get("hello")).toBe("Hola (es)");
    await i18n.setLocale("fr");
    expect(calls).toBe(2);
    expect(i18n.locale).toBe("fr");
  });
});

describe("current locale and subscriptions", () => {
  it("notifies on locale change and on load, and can unsubscribe", async () => {
    const i18n = new I18nModern({
      defaultLocale: "en",
      locales: { hello: "Hello" },
    });
    i18n.loadFromValue({ hello: "Hola" }, "es");
    let count = 0;
    const off = i18n.subscribe(() => count++);
    await i18n.setLocale("es");
    expect(count).toBe(1);
    expect(i18n.t("hello")).toBe("Hola");
    expect(i18n.get("hello", { locale: "en" })).toBe("Hello");
    await i18n.setLocale("es");
    expect(count).toBe(1);
    i18n.loadFromValue({ bye: "Adiós" }, "es");
    expect(count).toBe(2);
    off();
    await i18n.setLocale("en");
    expect(count).toBe(2);
  });

  it("t can be detached from the instance", () => {
    const { t } = new I18nModern({
      defaultLocale: "en",
      locales: { hi: "Hi [name]" },
    });
    expect(t("hi", { name: "Ana" })).toBe("Hi Ana");
  });
});

describe("precompiled locales", () => {
  const values = { name: "Uriel", age: 25 };

  it("survive JSON and behave like the raw locale", () => {
    const compiled = JSON.parse(JSON.stringify(compileLocale(en)));
    const i18n = new RuntimeI18n({ defaultLocale: "en-US", locales: compiled });
    expect(i18n.get("home.greetings", { values })).toBe("Hello Uriel");
    expect(
      i18n.get("profile.greetings", { values: { ...values, gender: "male" } })
    ).toBe("Hello Mr Uriel");
    expect(
      i18n.get("notificationsCount", { values: { notificationsCount: 5 } })
    ).toBe("You have 5 notifications");
    expect(
      i18n.get("pagination.selected", { values: { selected: 10, total: 10 } })
    ).toBe("All 10 rows selected");
  });

  it("the runtime build refuses raw locales with a clear error", () => {
    const i18n = new RuntimeI18n({ defaultLocale: "en", locales: { a: "A" } });
    expect(() => i18n.get("a")).toThrow("precompiled");
  });

  it("raw and compiled sources of one locale can be mixed", () => {
    const i18n = new I18nModern({
      defaultLocale: "en",
      locales: compileLocale({ a: { x: "X" } }),
    });
    i18n.loadFromValue({ a: { y: "Y [n]" } }, "en");
    expect(i18n.get("a.x")).toBe("X");
    expect(i18n.get("a.y", { values: { n: 1 } })).toBe("Y 1");
  });
});

describe("typed keys", () => {
  it("accepts known keys", () => {
    const i18n = new I18nModern<typeof en>("en-US", en);
    expect(i18n.get("home.title")).toBe("welcome to my site");
    // @ts-expect-error unknown key
    expect(i18n.get("home.nope")).toBe("");
  });
});

describe("matchLocale", () => {
  const available = ["en", "es", "pt-BR"];
  it("finds the closest available locale", () => {
    expect(matchLocale(["es-MX", "en"], available)).toBe("es");
    expect(matchLocale("pt", available)).toBe("pt-BR");
    expect(matchLocale("pt_br", available)).toBe("pt-BR");
    expect(matchLocale(["fr", "en-GB"], available)).toBe("en");
    expect(matchLocale(["fr"], available)).toBeUndefined();
    expect(matchLocale(["fr"], available, "en")).toBe("en");
  });
});

describe("placeholder formats", () => {
  const when = new Date(Date.UTC(2026, 2, 5, 12, 0, 0));
  const i18n = new I18nModern({
    defaultLocale: "en-US",
    locales: {
      total: "Total: [amount:currency:USD]",
      views: "[n:number] views ([n:compact])",
      ratio: "[r:percent] done",
      round: "[n:integer]",
      day: "On [when:date:long]",
      plain: "On [when]",
      shout: "[name:upper]!",
      odd: "[a:b c] [x:nope] [n:number]",
    },
    formats: { upper: (value) => String(value).toUpperCase() },
  });
  i18n.loadFromValue(
    { total: "Total: [amount:currency:EUR]", views: "[n:number] vistas" },
    "es-ES"
  );
  i18n.loadFromValue({ views: "[n:number] Aufrufe" }, "de-DE");

  it("formats numbers with the locale of the message", () => {
    expect(i18n.t("total", { amount: 1234.5 })).toBe("Total: $1,234.50");
    expect(i18n.t("views", { n: 1234567 })).toBe("1,234,567 views (1.2M)");
    expect(i18n.t("views", { n: 1234567 }, "de-DE")).toBe("1.234.567 Aufrufe");
    expect(i18n.t("total", { amount: 5 }, "es-ES")).toContain("5,00");
    expect(i18n.t("ratio", { r: 0.25 })).toBe("25% done");
    expect(i18n.t("round", { n: 2.6 })).toBe("3");
  });

  it("a message inherited from the default locale keeps that locale's format", () => {
    expect(i18n.t("ratio", { r: 0.5 }, "es-ES")).toBe("50% done");
  });

  it("formats dates, also without an explicit format", () => {
    const expected = new Intl.DateTimeFormat("en-US", {
      dateStyle: "long",
    }).format(when);
    const medium = new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
    }).format(when);
    expect(i18n.t("day", { when })).toBe(`On ${expected}`);
    expect(i18n.t("plain", { when })).toBe(`On ${medium}`);
  });

  it("uses custom formats and leaves unknown ones as plain text", () => {
    expect(i18n.t("shout", { name: "ana" })).toBe("ANA!");
    expect(i18n.t("odd", { x: 7, n: "abc" })).toBe("[a:b c] 7 abc");
    expect(i18n.t("total")).toBe("Total: [amount:currency:USD]");
  });
});
