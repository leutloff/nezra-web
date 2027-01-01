"use client";

import { useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

import { useLanguage } from "./language-provider";
import type { Saving } from "./use-saving";

/** Says whether the check is saved, and offers to try again and to delete it. */
export function SavingStatus({ saving, isDeleted }: { saving: Saving; isDeleted: boolean }) {
  const { t } = useLanguage();

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      {/* Always present, so that assistive technology announces a new text. */}
      <p role="status">{t.saving.states[saving.state]}</p>
      {(saving.state === "failed" || saving.isRetrying) && (
        <Button
          variant="outline"
          size="sm"
          disabled={saving.isRetrying}
          // Keeps the keyboard focus meanwhile, in case it fails again.
          focusableWhenDisabled
          onClick={saving.retry}
          className="aria-disabled:opacity-50"
        >
          {t.saving.retry}
        </Button>
      )}
      {isDeleted && (
        <p ref={focus} tabIndex={-1} className="outline-none">
          {t.saving.deleted}
        </p>
      )}
      {saving.canDelete && <DeleteButton saving={saving} />}
      {saving.deletingFailed && <p role="alert">{t.saving.deletingFailed}</p>}
    </div>
  );
}

/** The button that had the focus is gone after the deletion. */
function focus(element: HTMLElement | null) {
  element?.focus();
}

function DeleteButton({ saving: { isDeleting, deleteCheck } }: { saving: Saving }) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const { title, description, confirm, cancel } = t.saving.confirmation;

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger
        render={
          <Button
            variant="link"
            size="sm"
            disabled={isDeleting}
            focusableWhenDisabled
            className="ml-auto px-0 aria-disabled:opacity-50"
          />
        }
      >
        {t.saving.delete}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          {/* The first button gets the focus, which must not delete anything. */}
          <AlertDialogCancel>{cancel}</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              setIsOpen(false);
              void deleteCheck();
            }}
          >
            {confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
