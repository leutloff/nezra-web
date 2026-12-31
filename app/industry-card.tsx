"use client";

import { useRouter } from "next/navigation";
import { useTransition, type Dispatch } from "react";

import { Button } from "@/components/ui/button";

import type { Industry } from "../lib/backend/industries";
import { useLanguage } from "./language-provider";
import { NumberedCard } from "./numbered-card";
import type { QuickCheckAction } from "./quick-check-state";

/** `industries` is `null` when they could not be loaded. */
export function IndustryCard({
  industries,
  chosenId,
  dispatch,
}: {
  industries: Industry[] | null;
  chosenId: number | undefined;
  dispatch: Dispatch<QuickCheckAction>;
}) {
  const { language, t } = useLanguage();

  return (
    <NumberedCard number={1} heading={t.industries.heading}>
      {industries === null ? (
        <div className="flex flex-col items-start gap-2">
          <p>{t.industries.notAvailable}</p>
          <RetryButton />
        </div>
      ) : industries.length === 0 ? (
        <p>{t.industries.empty}</p>
      ) : (
        <div
          role="group"
          aria-label={t.industries.heading}
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {industries.map((industry) => (
            <Button
              key={industry.id}
              variant={industry.id === chosenId ? "default" : "outline"}
              aria-pressed={industry.id === chosenId}
              onClick={() => dispatch({ type: "industryChosen", industry })}
              className="h-auto min-h-9 min-w-0 wrap-anywhere whitespace-normal"
            >
              {language === "de" ? industry.nameDe : industry.nameEn}
            </Button>
          ))}
        </div>
      )}
    </NumberedCard>
  );
}

/** Renders the page again on the server. The form keeps its inputs. */
function RetryButton() {
  const { t } = useLanguage();
  const router = useRouter();
  const [loading, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      disabled={loading}
      // Keeps the keyboard focus while loading, in case it fails again.
      focusableWhenDisabled
      onClick={() => startTransition(() => router.refresh())}
      className="aria-disabled:opacity-50"
    >
      {loading ? t.industries.retrying : t.industries.retry}
    </Button>
  );
}
