"use client";

import type { Industry } from "../lib/backend/industries";
import { Header } from "./header";
import { PrivacyNotice } from "./privacy-notice";
import { SavedQuickCheck } from "./saved-quick-check";

export function StartView({
  industries,
  mayHaveCheck,
}: {
  /** `null` when they could not be loaded. */
  industries: Industry[] | null;
  /** Whether this browser has the identity of a visitor, who may have a saved check. */
  mayHaveCheck: boolean;
}) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3">
      <Header />
      <main className="flex flex-col gap-3">
        <SavedQuickCheck industries={industries} mayHaveCheck={mayHaveCheck} />
        <PrivacyNotice />
      </main>
    </div>
  );
}
