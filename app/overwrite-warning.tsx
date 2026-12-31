"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { useLanguage } from "./language-provider";

/** Asks before another industry overwrites the inputs. Escape keeps them. */
export function OverwriteWarning({
  open,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useLanguage();

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t.overwriteWarning.title}</AlertDialogTitle>
          <AlertDialogDescription>{t.overwriteWarning.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          {/* The first button gets the focus, which must not overwrite anything. */}
          <AlertDialogCancel>{t.overwriteWarning.cancel}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{t.overwriteWarning.confirm}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
