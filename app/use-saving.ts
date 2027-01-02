import { useEffect, useEffectEvent, useRef, useState } from "react";

import { ensureVisitor, forgetVisitor } from "../lib/backend/visitor";
import type { StoredInputs } from "../lib/quick-check/form-values";
import { createQuickCheck, deleteAllQuickChecks, updateQuickCheck } from "./quick-check-actions";

/** What the Server Actions store. They add the result and the constants. */
export type SavedInputs = StoredInputs & { industryId: number | null };

export type SavingState = "none" | "invalid" | "saving" | "saved" | "failed" | "switchedOff";

export interface Saving {
  state: SavingState;
  /** Whether `retry` is running. */
  isRetrying: boolean;
  retry: () => void;
  /** Whether there is a check to delete, or may be one after a failed save. */
  canDelete: boolean;
  isDeleting: boolean;
  deletingFailed: boolean;
  deleteCheck: () => Promise<void>;
}

/** Saves once the inputs have not changed for this time. */
const SAVE_DELAY_MS = 1_000;

// A key stands for everything that a check stores, so equal keys need no save.

interface Progress {
  /** The check that the next save updates, `null` to create one. */
  checkId: string | null;
  /** Whether a failed save may have stored a check, because its answer was lost. */
  mayBeStored: boolean;
  /**
   * What is stored or, before the first save, what the form opened with.
   * `null` after a failure: the backend may or may not have stored the inputs.
   */
  storedKey: string | null;
  /** What could not be saved. Only a change or `retry` leads to another attempt. */
  failedKey: string | null;
  isSwitchedOff: boolean;
}

/** Saves the inputs of the form automatically, one save at a time. */
export function useSaving({
  inputs,
  constantsVersion,
  isChanged,
  savedCheckId,
  onIndustryRejected,
  onDeleted,
}: {
  /** `null` while an input is missing or invalid. */
  inputs: SavedInputs | null;
  /** The version of the constants that the form calculates with. */
  constantsVersion: string;
  /** Whether the visitor has changed anything. Nothing is saved before. */
  isChanged: boolean;
  /** The check that the form opened with. */
  savedCheckId: string | null;
  /** The industry does not exist any more, so the check is saved without it. */
  onIndustryRejected: (id: number) => void;
  onDeleted: () => void;
}): Saving {
  const key = inputs && toKey(inputs, constantsVersion);
  const [progress, setProgress] = useState<Progress>({
    checkId: savedCheckId,
    mayBeStored: false,
    storedKey: key,
    failedKey: null,
    isSwitchedOff: false,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deletingFailed, setDeletingFailed] = useState(false);
  // Stands for the check that this form creates, over all attempts to create it.
  const creationKey = useRef<string | null>(null);
  const runningSave = useRef<Promise<void>>(Promise.resolve());
  const dueAt = useRef(0);
  /** For `deleteCheck`, during which the inputs can change. */
  const latestKey = useRef(key);

  // Industries that arrive later can fill the form without the visitor.
  if (!isChanged && progress.storedKey !== key) setProgress({ ...progress, storedKey: key });
  // Returning to these inputs later is a change like any other.
  else if (progress.failedKey !== null && progress.failedKey !== key) {
    setProgress({ ...progress, failedKey: null });
  }

  const mustSave =
    isChanged &&
    key !== null &&
    key !== progress.storedKey &&
    key !== progress.failedKey &&
    !progress.isSwitchedOff;
  const canStart = mustSave && !isSaving && !isDeleting;

  const startSaving = useEffectEvent(() => {
    if (!inputs) return;
    setIsSaving(true);
    creationKey.current ??= crypto.randomUUID();
    runningSave.current = save(inputs, progress.checkId, creationKey.current).then((outcome) => {
      const savedKey = toKey(outcome.inputs, constantsVersion);
      if (inputs.industryId !== null && outcome.inputs.industryId === null) {
        onIndustryRejected(inputs.industryId);
      }
      setProgress((current) => {
        switch (outcome.result) {
          case "saved":
            return { ...current, checkId: outcome.checkId, storedKey: savedKey, failedKey: null };
          case "failed":
            return {
              ...current,
              mayBeStored: current.mayBeStored || outcome.mayBeStored,
              storedKey: null,
              failedKey: savedKey,
            };
          case "switchedOff":
            return { ...current, isSwitchedOff: true };
        }
      });
      if (outcome.result === "saved") setDeletingFailed(false);
      setIsSaving(false);
      setIsRetrying(false);
    });
  });

  useEffect(() => {
    dueAt.current = Date.now() + SAVE_DELAY_MS;
    latestKey.current = key;
  }, [key]);

  useEffect(() => {
    if (!canStart) return;
    const timer = setTimeout(startSaving, Math.max(0, dueAt.current - Date.now()));
    return () => clearTimeout(timer);
  }, [canStart, key]);

  function retry() {
    dueAt.current = 0;
    setIsRetrying(true);
    setProgress({ ...progress, failedKey: null });
  }

  async function deleteCheck() {
    // Cancels a planned save. A running one could store a check after the deletion.
    setIsDeleting(true);
    setDeletingFailed(false);
    await runningSave.current;

    const isCheckDeleted = await deleteChecks();
    // Without the identity, the checks could not be deleted any more.
    if (isCheckDeleted && (await forgetVisitor()).ok) {
      onDeleted();
      return;
    }
    if (isCheckDeleted) {
      // Only the next change may store a check again.
      const storedKey = latestKey.current;
      setProgress((current) => ({
        ...current,
        checkId: null,
        mayBeStored: false,
        storedKey,
        failedKey: null,
      }));
    }
    setDeletingFailed(true);
    setIsDeleting(false);
  }

  function currentState(): SavingState {
    const stored = progress.checkId === null ? "none" : "saved";
    if (!isChanged) return stored;
    if (progress.isSwitchedOff) return "switchedOff";
    if (isSaving || mustSave) return "saving";
    if (key === null) return "invalid";
    return key === progress.failedKey ? "failed" : stored;
  }

  return {
    state: currentState(),
    isRetrying,
    retry,
    canDelete: progress.checkId !== null || progress.mayBeStored || deletingFailed,
    isDeleting,
    deletingFailed,
    deleteCheck,
  };
}

function toKey(inputs: SavedInputs, constantsVersion: string): string {
  const { industryId, tours, kmPerDay, workDays, vehicleCount, vehicleClassId } = inputs;
  return JSON.stringify([
    constantsVersion,
    industryId,
    tours.map(({ start, end }) => [start, end]),
    kmPerDay,
    workDays,
    vehicleCount,
    vehicleClassId,
    inputs.consumptionKwhPer100Km,
  ]);
}

type SaveOutcome = {
  /** What was sent last, without the industry if it does not exist any more. */
  inputs: SavedInputs;
} & (
  | { result: "saved"; checkId: string }
  | { result: "failed"; mayBeStored: boolean }
  | { result: "switchedOff" }
);

/** Creates the identity if needed and stores the inputs. Never rejects. */
async function save(
  inputs: SavedInputs,
  checkId: string | null,
  creationKey: string,
): Promise<SaveOutcome> {
  let sent = inputs;
  let mayBeStored = false;
  try {
    const visitor = await ensureVisitor();
    if (!visitor.ok) {
      return visitor.error === "switched_off"
        ? { inputs, result: "switchedOff" }
        : { inputs, result: "failed", mayBeStored };
    }

    mayBeStored = true;
    let answer = await store(sent, checkId, creationKey);
    if (!answer.ok && answer.error === "unknown_industry") {
      sent = { ...inputs, industryId: null };
      answer = await store(sent, checkId, creationKey);
    }
    if (answer.ok) return { inputs: sent, result: "saved", checkId: answer.quickCheck.id };
  } catch (error) {
    console.error("Saving the check failed:", error);
  }
  return { inputs: sent, result: "failed", mayBeStored };
}

/** Updates the check, or creates a new one if it was deleted elsewhere. */
async function store(inputs: SavedInputs, checkId: string | null, creationKey: string) {
  if (checkId !== null) {
    const answer = await updateQuickCheck(checkId, inputs);
    if (answer.ok || answer.error !== "not_found") return answer;
  }
  return createQuickCheck(creationKey, inputs);
}

async function deleteChecks(): Promise<boolean> {
  try {
    return (await deleteAllQuickChecks()).ok;
  } catch (error) {
    console.error("Deleting the checks failed:", error);
    return false;
  }
}
