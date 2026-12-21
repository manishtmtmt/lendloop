"use client";

import type { ComponentProps } from "react";
import Button from "@/components/ui/Button";
import ErrorMessage from "@/components/ui/ErrorMessage";
import { useAsyncAction } from "@/hooks/useAsyncAction";

type ConfirmActionButtonProps = {
  label: string;
  // Asked before running. Leave it out for actions that are easy to undo.
  confirmMessage?: string;
  variant?: ComponentProps<typeof Button>["variant"];
  onAction: () => Promise<unknown>;
};

// A button that runs one change and shows its error underneath.
export default function ConfirmActionButton({
  label,
  confirmMessage,
  variant = "secondary",
  onAction,
}: ConfirmActionButtonProps) {
  const { run, isPending, error } = useAsyncAction(onAction);

  function handleClick() {
    if (confirmMessage === undefined || window.confirm(confirmMessage)) {
      void run();
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant={variant} onClick={handleClick} disabled={isPending}>
        {label}
      </Button>
      <ErrorMessage message={error} />
    </div>
  );
}
