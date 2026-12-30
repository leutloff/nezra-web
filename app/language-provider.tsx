"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import type { Messages } from "@/lib/i18n/de";
import { LANGUAGE_COOKIE, messages, type Language } from "@/lib/i18n/language";

const ONE_YEAR_IN_SECONDS = 365 * 24 * 60 * 60;

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Messages;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  initialLanguage,
  children,
}: {
  initialLanguage: Language;
  children: ReactNode;
}) {
  const [language, setState] = useState(initialLanguage);

  function setLanguage(next: Language) {
    setState(next);
    document.documentElement.lang = next;
    // The layout reads this cookie, so that a refresh keeps the language.
    document.cookie = `${LANGUAGE_COOKIE}=${next}; Path=/; Max-Age=${ONE_YEAR_IN_SECONDS}; SameSite=Lax`;
  }

  return (
    <LanguageContext value={{ language, setLanguage, t: messages[language] }}>
      {children}
    </LanguageContext>
  );
}

/** The current language, its texts as `t`, and the function to switch it. */
export function useLanguage(): LanguageContextValue {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("useLanguage() needs a LanguageProvider");
  return value;
}
