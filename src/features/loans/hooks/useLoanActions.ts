import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import type { LoanAction } from "@convex/lib/loanStatus";

// The owner's actions on a loan, by name. Convex checks the owner and the
// status again for each one.
export function useLoanActions(): Record<
  LoanAction,
  (args: { loanId: Id<"loans"> }) => Promise<null>
> {
  return {
    approve: useMutation(api.loans.approveLoan),
    decline: useMutation(api.loans.declineLoan),
    markReturned: useMutation(api.loans.markLoanReturned),
  };
}
