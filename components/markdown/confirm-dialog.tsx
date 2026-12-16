"use client";

import { Content } from "@radix-ui/react-alert-dialog";

import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  onRestoreFocus: () => void;
  container: HTMLDialogElement | null;
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
  onRestoreFocus,
  container,
}: ConfirmDialogProps) {
  const restoreFocus = (event: Event) => {
    event.preventDefault();
    onRestoreFocus();
  };
  const body = (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction onClick={onConfirm}>{confirmLabel}</AlertDialogAction>
      </AlertDialogFooter>
    </>
  );

  return (
    <AlertDialog
      open={open}
      onOpenChange={(o) => {
        if (!o) onCancel();
      }}
    >
      {container ? (
        <AlertDialogPortal container={container}>
          <AlertDialogOverlay />
          <Content
            onCloseAutoFocus={restoreFocus}
            className={cn(
              "fixed top-1/2 left-1/2 z-50 grid max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg",
              "-translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-lg border",
              "bg-background p-5 text-foreground shadow-lg",
            )}
          >
            {body}
          </Content>
        </AlertDialogPortal>
      ) : (
        <AlertDialogContent onCloseAutoFocus={restoreFocus}>{body}</AlertDialogContent>
      )}
    </AlertDialog>
  );
}
