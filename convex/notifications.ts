import { v } from "convex/values";
import { internal } from "./_generated/api";
import { env, internalAction, internalQuery } from "./_generated/server";
import { postSignedPayload } from "./lib/signedRequests";

// n8n's webhook for workflow 1, below N8N_BASE_URL.
export const LOAN_REQUESTED_PATH = "/webhook/lendloop/loan-requested";

// Only what the email needs. No user ids, Clerk ids or borrower email.
export const getLoanRequestedPayload = internalQuery({
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    const loan = await ctx.db.get("loans", loanId);
    if (loan === null) {
      return null;
    }
    const [tool, owner, borrower] = await Promise.all([
      ctx.db.get("tools", loan.toolId),
      ctx.db.get("users", loan.ownerId),
      ctx.db.get("users", loan.borrowerId),
    ]);
    if (tool === null || owner === null || borrower === null) {
      return null;
    }
    return {
      // The same request always has the same id, so n8n can spot a repeat.
      eventId: `loan-requested:${loan._id}`,
      ownerName: owner.name,
      ownerEmail: owner.email,
      borrowerName: borrower.name,
      toolName: tool.name,
      startDate: loan.startDate,
      endDate: loan.endDate,
    };
  },
});

// Tells n8n about a new request, so that it can email the tool's owner.
export const notifyLoanRequested = internalAction({
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    const payload = await ctx.runQuery(
      internal.notifications.getLoanRequestedPayload,
      { loanId },
    );
    if (payload === null) {
      // The loan or tool was deleted before this ran: nothing to tell.
      return null;
    }
    const response = await postSignedPayload(
      `${env.N8N_BASE_URL}${LOAN_REQUESTED_PATH}`,
      env.N8N_SHARED_SECRET,
      payload,
      Date.now(),
    );
    if (!response.ok) {
      // Thrown so the failure shows in the Convex logs. Step 18 adds retries.
      throw new Error(`n8n answered ${response.status} for ${payload.eventId}`);
    }
    return null;
  },
});
