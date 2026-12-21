import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { recordEventOnce } from "./lib/processedEvents";

// The most loans one daily run handles. Any left over are picked up by the
// next run, because they stay "approved" until a reminder is recorded.
const MAX_REMINDERS_PER_RUN = 50;

// Approved loans whose last day was before `today`, with only what the
// reminder email and the write-back need.
export const listOverdueLoans = internalQuery({
  args: { today: v.string() },
  handler: async (ctx, { today }) => {
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_status_and_endDate", (q) =>
        q.eq("status", "approved").lt("endDate", today),
      )
      .take(MAX_REMINDERS_PER_RUN);

    return await Promise.all(
      loans.map(async (loan) => {
        const [tool, borrower] = await Promise.all([
          ctx.db.get("tools", loan.toolId),
          ctx.db.get("users", loan.borrowerId),
        ]);
        return {
          // One reminder per loan, so a repeated write-back counts once.
          eventId: `overdue-reminder:${loan._id}`,
          loanId: loan._id,
          borrowerName: borrower?.name ?? "Neighbour",
          borrowerEmail: borrower?.email ?? null,
          toolName: tool?.name ?? "the tool",
          endDate: loan.endDate,
        };
      }),
    );
  },
});

// n8n's write-back after emailing a borrower: the loan becomes overdue and
// remembers when it was reminded. A repeated event changes nothing.
export const recordReminderSent = internalMutation({
  args: { eventId: v.string(), loanId: v.string() },
  handler: async (ctx, { eventId, loanId }) => {
    const id = ctx.db.normalizeId("loans", loanId);
    if (id === null) {
      return { result: "unknown-loan" } as const;
    }
    if (!(await recordEventOnce(ctx, { eventId, type: "overdue-reminder" }))) {
      return { result: "duplicate" } as const;
    }
    const loan = await ctx.db.get("loans", id);
    // Returned in the meantime: the reminder no longer applies.
    if (loan === null || loan.status !== "approved") {
      return { result: "not-overdue" } as const;
    }
    await ctx.db.patch("loans", id, {
      status: "overdue",
      reminderSentAt: Date.now(),
    });
    return { result: "updated" } as const;
  },
});
