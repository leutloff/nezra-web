"use client";

import { useId, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import type { Language } from "@/lib/i18n/language";

import { useLanguage } from "./language-provider";

function GermanFlag() {
  return (
    <svg viewBox="0 0 5 3" aria-hidden="true" className="h-3 w-5 rounded-xs">
      <rect width="5" height="1" y="0" fill="#000000" />
      <rect width="5" height="1" y="1" fill="#DD0000" />
      <rect width="5" height="1" y="2" fill="#FFCE00" />
    </svg>
  );
}

function BritishFlag() {
  const clipId = useId();

  return (
    <svg viewBox="0 0 60 30" aria-hidden="true" className="h-3 w-5 rounded-xs">
      <clipPath id={clipId}>
        <rect width="60" height="30" />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <rect width="60" height="30" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#FFFFFF" strokeWidth="6" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" strokeWidth="2" />
        <path d="M30,0 V30 M0,15 H60" stroke="#FFFFFF" strokeWidth="10" />
        <path d="M30,0 V30 M0,15 H60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  );
}

const options: { language: Language; code: string; name: string; flag: ReactNode }[] = [
  { language: "de", code: "DE", name: "Deutsch", flag: <GermanFlag /> },
  { language: "en", code: "EN", name: "English", flag: <BritishFlag /> },
];

export function LanguageSwitch() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t.header.language}
      className="inline-flex shrink-0 gap-0.5 rounded-lg border p-0.5"
    >
      {options.map((option) => (
        <Button
          key={option.language}
          size="sm"
          variant={option.language === language ? "default" : "ghost"}
          aria-pressed={option.language === language}
          onClick={() => setLanguage(option.language)}
        >
          {option.flag}
          {option.code}{" "}
          <span lang={option.language} className="sr-only">
            {option.name}
          </span>
        </Button>
      ))}
    </div>
  );
}
