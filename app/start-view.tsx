"use client";

import type { Industry } from "../lib/backend/industries";
import { Header } from "./header";
import { useLanguage } from "./language-provider";

/** `industries` is `null` when they could not be loaded. */
export function StartView({ industries }: { industries: Industry[] | null }) {
  const { language, t } = useLanguage();

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-3">
      <Header />
      <main>
        <section
          aria-labelledby="industries-heading"
          className="flex flex-col gap-2"
        >
          <h2 id="industries-heading" className="text-lg font-semibold">
            {t.industries.heading}
          </h2>
          {industries === null ? (
            <p>{t.industries.notAvailable}</p>
          ) : industries.length === 0 ? (
            <p>{t.industries.empty}</p>
          ) : (
            <ol className="list-decimal pl-6">
              {industries.map((industry) => (
                <li key={industry.id}>
                  {language === "de" ? industry.nameDe : industry.nameEn}
                </li>
              ))}
            </ol>
          )}
        </section>
      </main>
    </div>
  );
}
