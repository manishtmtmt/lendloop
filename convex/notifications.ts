import { v, type Infer } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import {
  env,
  internalAction,
  internalQuery,
  type QueryCtx,
} from "./_generated/server";
import { DECISION_STATUSES } from "./lib/loanStatus";
import { nextRetryDelay } from "./lib/retry";
import { postSignedPayload } from "./lib/signedRequests";

// The emails Convex asks n8n to send, each with its n8n webhook below
// N8N_BASE_URL. A new kind of email is one more entry here and in
// PAYLOAD_BUILDERS.
export const NOTIFICATION_PATHS = {
  // Workflow 1: the owner hears about a new request.
  requested: "/webhook/lendloop/loan-requested",
  // Workflow 3: the borrower hears whether the owner said yes or no.
  decided: "/webhook/lendloop/loan-decided",
} as const;

const notificationKind = v.union(v.literal("requested"), v.literal("decided"));
type NotificationKind = Infer<typeof notificationKind>;

// The loan with its tool and both people, or null if any was deleted.
async function loadLoanParties(ctx: QueryCtx, loan: Doc<"loans">) {
  const [tool, owner, borrower] = await Promise.all([
    ctx.db.get("tools", loan.toolId),
    ctx.db.get("users", loan.ownerId),
    ctx.db.get("users", loan.borrowerId),
  ]);
  return tool === null || owner === null || borrower === null
    ? null
    : { tool, owner, borrower };
}

type LoanParties = NonNullable<Awaited<ReturnType<typeof loadLoanParties>>>;

// Each payload holds only what its email needs: names, the recipient's email,
// the tool and the dates. No user ids, Clerk ids or the other person's email.
const PAYLOAD_BUILDERS: Record<
  NotificationKind,
  (loan: Doc<"loans">, parties: LoanParties) => { eventId: string } | null
> = {
  requested: (loan, { tool, owner, borrower }) => ({
    // The same request always has the same id, so a repeat can be spotted.
    eventId: `loan-requested:${loan._id}`,
    ownerName: owner.name,
    ownerEmail: owner.email,
    borrowerName: borrower.name,
    toolName: tool.name,
    startDate: loan.startDate,
    endDate: loan.endDate,
  }),
  decided: (loan, { tool, owner, borrower }) => {
    const decision = DECISION_STATUSES.find((status) => status === loan.status);
    // Already returned before this ran: the answer is old news.
    if (decision === undefined) {
      return null;
    }
    return {
      eventId: `loan-decided:${loan._id}`,
      decision,
      borrowerName: borrower.name,
      borrowerEmail: borrower.email,
      ownerName: owner.name,
      toolName: tool.name,
      startDate: loan.startDate,
      endDate: loan.endDate,
    };
  },
};

export const getNotificationPayload = internalQuery({
  args: { kind: notificationKind, loanId: v.id("loans") },
  handler: async (ctx, { kind, loanId }) => {
    const loan = await ctx.db.get("loans", loanId);
    if (loan === null) {
      return null;
    }
    const parties = await loadLoanParties(ctx, loan);
    return parties === null ? null : PAYLOAD_BUILDERS[kind](loan, parties);
  },
});

// Asks n8n to send one email about a loan. A failed call is tried again
// later, up to RETRY_DELAYS_MS.length times.
export const sendLoanNotification = internalAction({
  args: {
    kind: notificationKind,
    loanId: v.id("loans"),
    attempt: v.optional(v.number()),
  },
  handler: async (ctx, { kind, loanId, attempt = 1 }) => {
    const payload = await ctx.runQuery(
      internal.notifications.getNotificationPayload,
      { kind, loanId },
    );
    if (payload === null) {
      // Deleted or changed before this ran: nothing to tell.
      return null;
    }

    const failure = await sendToN8n(NOTIFICATION_PATHS[kind], payload);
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
      internal.notifications.sendLoanNotification,
      { kind, loanId, attempt: attempt + 1 },
    );
    return null;
  },
});

// Sends the signed payload. Returns why it failed, or null if n8n accepted
// it. A network error counts as a failure too, so it is retried.
async function sendToN8n(
  path: string,
  payload: { eventId: string },
): Promise<string | null> {
  try {
    const response = await postSignedPayload(
      `${env.N8N_BASE_URL}${path}`,
      env.N8N_SHARED_SECRET,
      payload,
      Date.now(),
    );
    return response.ok ? null : `n8n answered ${response.status}`;
  } catch (cause) {
    return cause instanceof Error ? cause.message : "network error";
  }
}
