"use client";

import { useActionState } from "react";

import type { Industry } from "../lib/industry";

export type IndustryFormState =
  | { status: "idle" }
  | { status: "saved"; industry: Industry }
  | { status: "error"; error: string; name: string };

export type IndustryFormAction = (
  state: IndustryFormState,
  formData: FormData,
) => Promise<IndustryFormState>;

const initialState: IndustryFormState = { status: "idle" };

export function IndustryForm({ action }: { action: IndustryFormAction }) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction}>
      <label htmlFor="industry-name">Industry name</label>
      <input
        id="industry-name"
        name="name"
        type="text"
        readOnly={pending}
        // React resets the form after the action; keep the rejected input so it can be corrected.
        defaultValue={state.status === "error" ? state.name : ""}
        aria-describedby={state.status === "error" ? "industry-error" : undefined}
      />
      <button type="submit" disabled={pending}>
        Add industry
      </button>
      {state.status === "error" && (
        <p id="industry-error" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
