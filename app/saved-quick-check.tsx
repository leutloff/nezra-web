"use client";

import { useEffect, useState } from "react";

import type { Industry } from "../lib/backend/industries";
import type { StoredQuickCheck } from "../lib/backend/quick-checks";
import { useLanguage } from "./language-provider";
import { QuickCheck } from "./quick-check";
import { readLatestQuickCheck } from "./quick-check-actions";

interface Start {
  /** A new key starts the form again. */
  key: number;
  check: StoredQuickCheck | null;
  reason: "opened" | "loadingFailed" | "deleted";
}

const newCheck: Start = { key: 0, check: null, reason: "opened" };

/** Loads the visitor's last check, if there may be one, and then shows the form. */
export function SavedQuickCheck({
  industries,
  mayHaveCheck,
}: {
  industries: Industry[] | null;
  mayHaveCheck: boolean;
}) {
  const { t } = useLanguage();
  // Only the first value counts: saving creates the identity, and a new
  // rendering of the page must not replace the form by the loading message.
  const [start, setStart] = useState<Start | null>(mayHaveCheck ? null : newCheck);
  const isLoading = start === null;

  useEffect(() => {
    if (!isLoading) return;
    let isObsolete = false;
    void loadCheck().then((loaded) => {
      if (!isObsolete) setStart(loaded);
    });
    return () => {
      isObsolete = true;
    };
  }, [isLoading]);

  if (!start) return <p role="status">{t.saving.loading}</p>;
  return (
    <QuickCheck
      key={start.key}
      industries={industries}
      savedCheck={start.check}
      loadingFailed={start.reason === "loadingFailed"}
      isDeleted={start.reason === "deleted"}
      onLoadAgain={() => setStart(null)}
      onDeleted={() => setStart({ key: start.key + 1, check: null, reason: "deleted" })}
    />
  );
}

async function loadCheck(): Promise<Start> {
  try {
    const answer = await readLatestQuickCheck();
    if (answer.ok) return { ...newCheck, check: answer.quickCheck };
  } catch (error) {
    console.error("Loading the saved check failed:", error);
  }
  return { ...newCheck, reason: "loadingFailed" };
}
