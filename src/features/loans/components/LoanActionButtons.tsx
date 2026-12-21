"use client";

import Button from "@/components/ui/Button";
import ErrorMessage from "@/components/ui/ErrorMessage";
import { useAsyncAction } from "@/hooks/useAsyncAction";
import {
  loanActionsFor,
  type LoanAction,
  type LoanStatus,
} from "@convex/lib/loanStatus";

const ACTION_BUTTONS: Record<
  LoanAction,
  { label: string; variant: "primary" | "secondary" | "danger" }
> = {
  approve: { label: "Approve", variant: "primary" },
  decline: { label: "Decline", variant: "danger" },
  markReturned: { label: "Mark returned", variant: "secondary" },
};

type LoanActionButtonsProps = {
  status: LoanStatus;
  onAction: (action: LoanAction) => Promise<unknown>;
};

// Shows only the buttons the loan's status allows.
export default function LoanActionButtons({
  status,
  onAction,
}: LoanActionButtonsProps) {
  const { run, isPending, error } = useAsyncAction(onAction);
  const actions = loanActionsFor(status);
  if (actions.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        {actions.map((action) => (
          <Button
            key={action}
            variant={ACTION_BUTTONS[action].variant}
            disabled={isPending}
            onClick={() => void run(action)}
          >
            {ACTION_BUTTONS[action].label}
          </Button>
        ))}
      </div>
      <ErrorMessage message={error} />
    </div>
  );
}
