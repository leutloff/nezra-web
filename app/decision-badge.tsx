"use client";

import { CircleCheckIcon, CircleDashedIcon, CircleXIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import type { AssumptionsView } from "../lib/quick-check/assumptions-view";
import { useLanguage } from "./language-provider";

const BADGES = {
  GO: { Icon: CircleCheckIcon, colors: "bg-primary text-primary-foreground" },
  NO_GO: { Icon: CircleXIcon, colors: "bg-destructive text-white" },
  NONE: { Icon: CircleDashedIcon, colors: "bg-muted text-foreground/70" },
};

/** The decision as text, color and icon. `NONE` stands for no result. */
export function DecisionBadge({
  decision,
  className,
}: {
  decision: AssumptionsView["decision"];
  className: string;
}) {
  const { t } = useLanguage();
  const { Icon, colors } = BADGES[decision];

  return (
    <Badge className={`h-auto font-bold ${colors} ${className}`}>
      <Icon aria-hidden="true" />
      {t.result.badges[decision]}
    </Badge>
  );
}
