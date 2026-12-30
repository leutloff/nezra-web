import { de, type Messages } from "./de";
import { en } from "./en";

export type Language = "de" | "en";

export const LANGUAGE_COOKIE = "nezra-language";

export const messages: Record<Language, Messages> = { de, en };

/** The language of a stored value; German if it is missing or unknown. */
export function toLanguage(value: string | undefined): Language {
  return value === "en" ? "en" : "de";
}
