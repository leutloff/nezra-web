import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";

import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/lato/400.css";
import "@fontsource/lato/700.css";
import "./globals.css";
import { LANGUAGE_COOKIE, toLanguage } from "@/lib/i18n/language";

import { LanguageProvider } from "./language-provider";

export const metadata: Metadata = {
  title: "Nezra",
  description:
    "Planen Sie das Laden von Elektrofahrzeugen für Ihre kleine Flotte.",
  icons: {
    icon: [
      { url: "/icon/favicon.ico", sizes: "any" },
      { url: "/icon/favicon.svg", type: "image/svg+xml" },
      { url: "/icon/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/icon/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const language = toLanguage((await cookies()).get(LANGUAGE_COOKIE)?.value);

  return (
    <html lang={language}>
      <body>
        <LanguageProvider initialLanguage={language}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
