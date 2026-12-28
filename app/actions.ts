"use server";

import { revalidatePath } from "next/cache";

import { getDatabase } from "../lib/db/database";
import { addIndustry } from "../lib/industry";
import type { IndustryFormState } from "./industry-form";

export async function createIndustry(
  _previous: IndustryFormState,
  formData: FormData,
): Promise<IndustryFormState> {
  const raw = formData.get("name");
  const input = typeof raw === "string" ? raw : "";

  const result = addIndustry(getDatabase(), input);
  if (!result.ok) return { status: "error", error: result.error, name: input };

  revalidatePath("/");
  return { status: "saved", industry: result.industry };
}
