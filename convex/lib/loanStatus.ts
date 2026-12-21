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
