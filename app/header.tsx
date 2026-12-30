"use client";

import Image from "next/image";

import { useLanguage } from "./language-provider";
import { LanguageSwitch } from "./language-switch";

export function Header() {
  const { t } = useLanguage();

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Image
          src="/icon/nezra-logo-wordmark.svg"
          alt="Nezra"
          width={1517}
          height={560}
          preload
          className="h-7 w-auto shrink-0"
        />
        <h1 className="text-lg font-semibold">{t.header.title}</h1>
      </div>
      <LanguageSwitch />
    </header>
  );
}
