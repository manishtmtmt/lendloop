import { v } from "convex/values";

// The only list of loan statuses. The database, the functions and the pages
// all use it.
export const LOAN_STATUSES = [
  "pending",
  "approved",
  "declined",
  "returned",
  "overdue",
] as const;

export type LoanStatus = (typeof LOAN_STATUSES)[number];

export const loanStatus = v.union(
  ...LOAN_STATUSES.map((status) => v.literal(status)),
);

// The tool is out with the borrower, so these dates are taken.
export const BOOKED_STATUSES = [
  "approved",
  "overdue",
] as const satisfies readonly LoanStatus[];

// The loan is not finished yet, so the tool must not be deleted.
export const OPEN_STATUSES = [
  "pending",
  ...BOOKED_STATUSES,
] as const satisfies readonly LoanStatus[];

// What an owner can do to a loan, from which statuses, and whether the
// borrower is emailed about it. This table is the
// only place these rules live: Convex enforces it and the page uses it to
// decide which buttons to show.
export const LOAN_ACTION_NAMES = [
  "approve",
  "decline",
  "markReturned",
] as const;

export type LoanAction = (typeof LOAN_ACTION_NAMES)[number];

export const LOAN_ACTIONS: Record<
  LoanAction,
  { from: readonly LoanStatus[]; to: LoanStatus; notifiesBorrower: boolean }
> = {
  approve: { from: ["pending"], to: "approved", notifiesBorrower: true },
  decline: { from: ["pending"], to: "declined", notifiesBorrower: true },
  markReturned: {
    from: ["approved", "overdue"],
    to: "returned",
    notifiesBorrower: false,
  },
};

// The answers a borrower is emailed about.
export const DECISION_STATUSES = [
  "approved",
  "declined",
] as const satisfies readonly LoanStatus[];

export function canApplyLoanAction(
  action: LoanAction,
  status: LoanStatus,
): boolean {
  return LOAN_ACTIONS[action].from.includes(status);
}

// The actions that make sense for a loan in this status, in button order.
export function loanActionsFor(status: LoanStatus): LoanAction[] {
  return LOAN_ACTION_NAMES.filter((action) =>
    canApplyLoanAction(action, status),
  );
}
