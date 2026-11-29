import { getContext, setContext } from "svelte";
import { translations, type Locale, type Translations } from "./translations";

export const LOCALE_STORAGE_KEY = "feeden-locale";

const I18N_CONTEXT_KEY = Symbol("feeden-i18n");

export function isValidLocale(value: unknown): value is Locale {
  return value === "es" || value === "en";
}

export function detectBrowserLocale(
  languages?: readonly string[] | null,
  fallbackLanguage?: string | null,
): Locale {
  const rawList =
    languages !== undefined
      ? languages
      : typeof navigator !== "undefined"
        ? navigator.languages
        : null;
  const rawFallback =
    fallbackLanguage !== undefined
      ? fallbackLanguage
      : typeof navigator !== "undefined"
        ? navigator.language
        : null;

  const candidates: string[] = [];
  if (Array.isArray(rawList)) {
    for (const entry of rawList) {
      if (typeof entry === "string" && entry.trim().length > 0) {
        candidates.push(entry.trim().toLowerCase());
      }
    }
  }
  if (typeof rawFallback === "string" && rawFallback.trim().length > 0) {
    candidates.push(rawFallback.trim().toLowerCase());
  }

  if (candidates.length === 0) {
    return "es";
  }

  const speaksSpanish = candidates.some(
    (lang) => lang === "es" || lang.startsWith("es-") || lang.startsWith("es_"),
  );
  return speaksSpanish ? "es" : "en";
}

function readInitialLocale(): Locale {
  if (typeof window === "undefined") {
    return "es";
  }
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isValidLocale(saved)) {
      return saved;
    }
  } catch {
    return detectBrowserLocale();
  }
  return detectBrowserLocale();
}

function writeStoredLocale(locale: Locale): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    return;
  }
}

function syncDocumentMetadata(locale: Locale): void {
  if (typeof document === "undefined") {
    return;
  }
  document.documentElement.lang = locale;
  const copy = translations[locale];
  document.title = copy.meta.title;
  const desc = document.querySelector('meta[name="description"]');
  if (desc) {
    desc.setAttribute("content", copy.meta.description);
  }
}

export class I18nStore {
  locale = $state<Locale>("es");
  t = $derived<Translations>(translations[this.locale]);

  constructor(initialLocale?: Locale) {
    const resolved = initialLocale ?? readInitialLocale();
    this.locale = resolved;
    syncDocumentMetadata(resolved);
  }

  setLocale = (next: Locale): void => {
    if (!isValidLocale(next)) {
      return;
    }
    this.locale = next;
    writeStoredLocale(next);
    syncDocumentMetadata(next);
  };

  toggle = (): void => {
    this.setLocale(this.locale === "es" ? "en" : "es");
  };
}

export function createI18nStore(initialLocale?: Locale): I18nStore {
  return new I18nStore(initialLocale);
}

export function setI18n(store: I18nStore): I18nStore {
  return setContext(I18N_CONTEXT_KEY, store);
}

export function getI18n(): I18nStore {
  return getContext<I18nStore>(I18N_CONTEXT_KEY);
}
