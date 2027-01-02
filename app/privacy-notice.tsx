"use client";

import { useLanguage } from "./language-provider";

/** Always visible, so that visitors can read it before anything is stored. */
export function PrivacyNotice() {
  const { t } = useLanguage();

  return <p className="text-xs text-muted-foreground">{t.saving.notice}</p>;
}
