export type Locale = "it" | "en";
export const localeCookie = "queen-language";
export function validLocale(value?: string): Locale { return value === "en" ? "en" : "it"; }
