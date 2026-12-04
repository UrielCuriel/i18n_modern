import { describe, expect, it } from "bun:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { effectScope, nextTick, watchEffect } from "vue";
import { I18nModern } from "../../index";
import { useI18n as useReactI18n } from "../../react";
import { toStore } from "../../store";
import { useI18n as useVueI18n } from "../../vue";

const create = () => {
  const i18n = new I18nModern({
    defaultLocale: "en",
    locales: { hi: "Hi [name]" },
  });
  i18n.loadFromValue({ hi: "Hola [name]" }, "es");
  return i18n;
};

describe("react", () => {
  it("renders with the current locale", async () => {
    const i18n = create();
    const Greeting = () => {
      const { t, locale } = useReactI18n(i18n);
      return createElement("p", null, `${locale}: ${t("hi", { name: "Ana" })}`);
    };
    expect(renderToString(createElement(Greeting))).toBe("<p>en: Hi Ana</p>");
    await i18n.setLocale("es");
    expect(renderToString(createElement(Greeting))).toBe("<p>es: Hola Ana</p>");
  });

  it("the snapshot changes with the locale and with new translations", async () => {
    const i18n = create();
    const first = i18n.revision;
    await i18n.setLocale("es");
    const second = i18n.revision;
    i18n.loadFromValue({ bye: "Adiós" }, "es");
    expect(second).toBeGreaterThan(first);
    expect(i18n.revision).toBeGreaterThan(second);
  });
});

describe("vue", () => {
  it("t and locale are reactive and stop with the scope", async () => {
    const i18n = create();
    const seen: string[] = [];
    const scope = effectScope();
    scope.run(() => {
      const { t, locale } = useVueI18n(i18n);
      watchEffect(() => {
        seen.push(`${locale.value}: ${t("hi", { name: "Ana" })}`);
      });
    });
    await i18n.setLocale("es");
    await nextTick();
    i18n.loadFromValue({ hi: "¡Hola [name]!" }, "es");
    await nextTick();
    expect(seen).toEqual(["en: Hi Ana", "es: Hola Ana", "es: ¡Hola Ana!"]);
    scope.stop();
    await i18n.setLocale("en");
    await nextTick();
    expect(seen.length).toBe(3);
  });
});

describe("store", () => {
  it("follows the Svelte store contract", async () => {
    const i18n = create();
    const seen: string[] = [];
    const stop = toStore(i18n).subscribe(($i18n) => {
      seen.push($i18n.t("hi", { name: "Ana" }));
    });
    await i18n.setLocale("es");
    stop();
    await i18n.setLocale("en");
    expect(seen).toEqual(["Hi Ana", "Hola Ana"]);
  });
});

describe("typed instances", () => {
  it("bindings keep the typed keys of the instance", () => {
    const messages = { home: { title: "Home" } };
    const i18n = new I18nModern<typeof messages>("en", messages);

    const Title = () => {
      const { t } = useReactI18n(i18n);
      // @ts-expect-error unknown key
      t("home.nope");
      return createElement("h1", null, t("home.title"));
    };
    expect(renderToString(createElement(Title))).toBe("<h1>Home</h1>");

    const scope = effectScope();
    scope.run(() => {
      const { t } = useVueI18n(i18n);
      // @ts-expect-error unknown key
      t("home.nope");
      expect(t("home.title")).toBe("Home");
    });
    scope.stop();

    toStore(i18n).subscribe(($i18n) => {
      // @ts-expect-error unknown key
      $i18n.t("home.nope");
      expect($i18n.t("home.title")).toBe("Home");
    })();
  });
});
