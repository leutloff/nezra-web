"use client";

import type { Industry } from "../lib/backend/industries";
import { Header } from "./header";
import { QuickCheck } from "./quick-check";

/** `industries` is `null` when they could not be loaded. */
export function StartView({ industries }: { industries: Industry[] | null }) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3">
      <Header />
      <main>
        <QuickCheck industries={industries} />
      </main>
    </div>
  );
}
