import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createI18nStore,
  detectBrowserLocale,
  isValidLocale,
  LOCALE_STORAGE_KEY,
} from "./store.svelte";
import { translations } from "./translations";

function collectStrings(value: unknown, path = ""): Array<{ path: string; text: string }> {
  if (typeof value === "string") {
    return [{ path, text: value }];
  }
  if (Array.isArray(value)) {
    return value.flatMap((entry, index) => collectStrings(entry, `${path}[${index}]`));
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, child]) =>
      collectStrings(child, path ? `${path}.${key}` : key),
    );
  }
  return [];
}

describe("i18n store and bilingual dictionary", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = "";
    document.title = "";
    vi.restoreAllMocks();
  });

  it("autodetects ES for any Spanish locale and EN for non-Spanish locales", () => {
    expect(detectBrowserLocale(["es-AR"], "es-AR")).toBe("es");
    expect(detectBrowserLocale(["es-ES"], "es-ES")).toBe("es");
    expect(detectBrowserLocale(["es-419"], "es-419")).toBe("es");
    expect(detectBrowserLocale(["en-US", "es-MX"], "en-US")).toBe("es");
    expect(detectBrowserLocale([], "es")).toBe("es");

    expect(detectBrowserLocale(["en-US"], "en-US")).toBe("en");
    expect(detectBrowserLocale(["pt-BR", "en-US"], "pt-BR")).toBe("en");
    expect(detectBrowserLocale(["fr-FR"], "fr-FR")).toBe("en");
    expect(detectBrowserLocale([], "de")).toBe("en");
    expect(detectBrowserLocale([], "")).toBe("es");
  });

  it("initializes from browser language when no saved preference exists", () => {
    vi.spyOn(window.navigator, "languages", "get").mockReturnValue(["es-AR", "en-US"]);
    const esStore = createI18nStore();
    expect(esStore.locale).toBe("es");
    expect(esStore.t.nav.watchKick).toBe("Ver en Kick");
    expect(document.documentElement.lang).toBe("es");

    vi.spyOn(window.navigator, "languages", "get").mockReturnValue(["en-US"]);
    vi.spyOn(window.navigator, "language", "get").mockReturnValue("en-US");
    const enStore = createI18nStore();
    expect(enStore.locale).toBe("en");
    expect(enStore.t.nav.watchKick).toBe("Watch on Kick");
    expect(document.documentElement.lang).toBe("en");
  });

  it("switches between ES and EN, persists to localStorage, and updates html lang", () => {
    const store = createI18nStore("es");

    store.setLocale("en");
    expect(store.locale).toBe("en");
    expect(store.t.nav.watchKick).toBe("Watch on Kick");
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("en");
    expect(document.documentElement.lang).toBe("en");

    store.toggle();
    expect(store.locale).toBe("es");
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("es");
    expect(document.documentElement.lang).toBe("es");
  });

  it("prioritizes localStorage over browser language and ignores invalid saved values", () => {
    vi.spyOn(window.navigator, "languages", "get").mockReturnValue(["es-AR"]);
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "en");
    const hydrated = createI18nStore();
    expect(hydrated.locale).toBe("en");

    window.localStorage.setItem(LOCALE_STORAGE_KEY, "pt");
    const fallback = createI18nStore();
    expect(fallback.locale).toBe("es");
    expect(isValidLocale("es")).toBe(true);
    expect(isValidLocale("en")).toBe(true);
    expect(isValidLocale("fr")).toBe(false);
  });

  it("contains matching non-empty ES and EN strings with zero em dashes", () => {
    const esEntries = collectStrings(translations.es);
    const enEntries = collectStrings(translations.en);

    expect(esEntries.map((item) => item.path)).toEqual(enEntries.map((item) => item.path));

    for (const entry of [...esEntries, ...enEntries]) {
      expect(entry.text.trim().length, `empty string at ${entry.path}`).toBeGreaterThan(0);
      expect(entry.text.includes("\u2014"), `em dash found at ${entry.path}`).toBe(false);
    }
  });
});
