import { useId, type ReactNode } from "react";

import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/** One step of the form. `action` stands at the end of the heading line. */
export function NumberedCard({
  number,
  heading,
  action,
  children,
}: {
  number: number;
  heading: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const headingId = useId();

  return (
    <Card size="sm" role="region" aria-labelledby={headingId} className="gap-2">
      <CardHeader className="items-center">
        <CardTitle className="flex min-h-7 items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-flex size-6 items-center justify-center rounded-full bg-primary/10 font-sans text-xs text-primary"
          >
            {number}
          </span>
          <h2 id={headingId} className="text-base font-semibold">
            {heading}
          </h2>
        </CardTitle>
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
