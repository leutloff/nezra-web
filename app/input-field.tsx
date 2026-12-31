import { useId, type ComponentProps, type ReactNode } from "react";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

/** A labeled input with its error, which assistive technology reads with it. */
export function InputField({
  label,
  labelAction,
  unit,
  hint,
  notice,
  error,
  groupErrorId,
  onValueChange,
  ...input
}: Omit<ComponentProps<"input">, "id" | "onChange" | "aria-invalid" | "aria-describedby"> & {
  label: string;
  /** Stands beside the label. */
  labelAction?: ReactNode;
  unit?: string;
  hint?: string;
  /** Highlights the input. Screen readers announce it when it appears. */
  notice?: string | null;
  error?: string;
  /** The ID of an error that concerns this input and others. */
  groupErrorId?: string;
  onValueChange: (value: string) => void;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const noticeId = `${id}-notice`;
  const errorId = `${id}-error`;
  const invalid = error !== undefined || groupErrorId !== undefined;
  const describedBy = [
    hint && hintId,
    notice && noticeId,
    error && errorId,
    groupErrorId,
  ].filter(Boolean);

  return (
    <Field data-invalid={invalid} className="gap-1">
      <div className="flex min-h-6 items-center gap-1.5">
        <FieldLabel htmlFor={id}>
          {label}
          {unit && <span className="sr-only"> in {unit}</span>}
        </FieldLabel>
        {labelAction}
      </div>
      <div className="relative">
        <Input
          {...input}
          id={id}
          autoComplete="off"
          onChange={(event) => onValueChange(event.target.value)}
          aria-invalid={invalid}
          aria-describedby={describedBy.join(" ") || undefined}
          data-highlighted={notice ? true : undefined}
          className={`tabular-nums data-highlighted:border-primary data-highlighted:bg-primary/10 ${unit ? "pr-22" : ""}`}
        />
        {unit && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-xs text-foreground/70"
          >
            {unit}
          </span>
        )}
      </div>
      {hint && (
        <FieldDescription id={hintId} className="text-xs">
          {hint}
        </FieldDescription>
      )}
      {notice !== undefined && (
        // Always present: screen readers only announce changes of a known element.
        <p id={noticeId} role="status" className="text-xs text-primary empty:hidden">
          {notice}
        </p>
      )}
      <FieldError className="text-xs" id={errorId}>{error}</FieldError>
    </Field>
  );
}
