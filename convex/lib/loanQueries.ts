import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { datesOverlap } from "./loanDates";
import { BOOKED_STATUSES, OPEN_STATUSES } from "./loanStatus";

// True if the tool is already booked for any day in the range.
export async function isToolBooked(
  ctx: QueryCtx,
  toolId: Id<"tools">,
  range: { startDate: string; endDate: string },
): Promise<boolean> {
  for (const status of BOOKED_STATUSES) {
    // Only loans that end on or after the new start can overlap it.
    const loans = ctx.db
      .query("loans")
      .withIndex("by_toolId_and_status_and_endDate", (q) =>
        q
          .eq("toolId", toolId)
          .eq("status", status)
          .gte("endDate", range.startDate),
      );
    for await (const loan of loans) {
      if (datesOverlap(loan, range)) {
        return true;
      }
    }
  }
  return false;
}

// True if the tool has a loan that is not finished yet.
export async function hasOpenLoan(
  ctx: QueryCtx,
  toolId: Id<"tools">,
): Promise<boolean> {
  for (const status of OPEN_STATUSES) {
    const loan = await ctx.db
      .query("loans")
      .withIndex("by_toolId_and_status_and_endDate", (q) =>
        q.eq("toolId", toolId).eq("status", status),
      )
      .first();
    if (loan !== null) {
      return true;
    }
  }
  return false;
}
