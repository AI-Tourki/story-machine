// en.json defines the shape; TypeScript fails the build if ar.json is missing a key.
export type Dictionary = typeof import("./dictionaries/en.json");

const dictionaries: Record<"en" | "ar", () => Promise<Dictionary>> = {
  en: () => import("./dictionaries/en.json").then((m) => m.default),
  ar: () => import("./dictionaries/ar.json").then((m) => m.default),
};

export type Locale = keyof typeof dictionaries;

export const locales = Object.keys(dictionaries) as Locale[];

export const hasLocale = (locale: string): locale is Locale =>
  locale in dictionaries;

export const getDictionary = (locale: Locale) => dictionaries[locale]();

export const directionOf = (locale: Locale) => (locale === "ar" ? "rtl" : "ltr");
