import { v } from "convex/values";
import { internal } from "./_generated/api";
import { env, internalAction, internalQuery } from "./_generated/server";
import { nextRetryDelay } from "./lib/retry";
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
// A failed call is tried again later, up to RETRY_DELAYS_MS.length times.
export const notifyLoanRequested = internalAction({
  args: { loanId: v.id("loans"), attempt: v.optional(v.number()) },
  handler: async (ctx, { loanId, attempt = 1 }) => {
    const payload = await ctx.runQuery(
      internal.notifications.getLoanRequestedPayload,
      { loanId },
    );
    if (payload === null) {
      // The loan or tool was deleted before this ran: nothing to tell.
      return null;
    }

    const failure = await sendToN8n(payload);
    if (failure === null) {
      return null;
    }
    const delay = nextRetryDelay(attempt);
    if (delay === null) {
      // Thrown so that the final failure shows as an error in the Convex logs.
      throw new Error(
        `Gave up on ${payload.eventId} after ${attempt} tries: ${failure}`,
      );
    }
    console.warn(`Try ${attempt} for ${payload.eventId} failed: ${failure}`);
    await ctx.scheduler.runAfter(
      delay,
      internal.notifications.notifyLoanRequested,
      { loanId, attempt: attempt + 1 },
    );
    return null;
  },
});

// Sends the signed payload. Returns why it failed, or null if n8n accepted
// it. A network error counts as a failure too, so it is retried.
async function sendToN8n(payload: { eventId: string }): Promise<string | null> {
  try {
    const response = await postSignedPayload(
      `${env.N8N_BASE_URL}${LOAN_REQUESTED_PATH}`,
      env.N8N_SHARED_SECRET,
      payload,
      Date.now(),
    );
    return response.ok ? null : `n8n answered ${response.status}`;
  } catch (cause) {
    return cause instanceof Error ? cause.message : "network error";
  }
}
