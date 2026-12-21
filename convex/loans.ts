import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { getUserName, requireAdmin, requireUser } from "./lib/auth";
import { checkLoanDates } from "./lib/loanDates";
import { isToolBooked } from "./lib/loanQueries";
import {
  canApplyLoanAction,
  LOAN_ACTIONS,
  type LoanAction,
} from "./lib/loanStatus";

// The fields both request lists show. Only the names are sent, never whole
// user or tool records.
async function toLoanSummary(ctx: QueryCtx, loan: Doc<"loans">) {
  const tool = await ctx.db.get("tools", loan.toolId);
  return {
    _id: loan._id,
    toolName: tool?.name ?? "Deleted tool",
    startDate: loan.startDate,
    endDate: loan.endDate,
    status: loan.status,
  };
}

// Moves a loan to a new status, if the signed-in person owns the tool and the
// loan's current status allows it.
async function applyLoanAction(
  ctx: MutationCtx,
  loanId: Id<"loans">,
  action: LoanAction,
): Promise<null> {
  const user = await requireUser(ctx);
  const loan = await ctx.db.get("loans", loanId);
  if (loan === null) {
    throw new ConvexError("Loan not found.");
  }
  if (loan.ownerId !== user._id) {
    throw new ConvexError("Only the tool's owner can do this.");
  }
  if (!canApplyLoanAction(action, loan.status)) {
    throw new ConvexError(`A ${loan.status} loan cannot be changed this way.`);
  }
  // Two pending requests can ask for the same days, so check again here.
  if (action === "approve" && (await isToolBooked(ctx, loan.toolId, loan))) {
    throw new ConvexError("This tool is already lent out on those dates.");
  }
  await ctx.db.patch("loans", loan._id, { status: LOAN_ACTIONS[action].to });
  if (LOAN_ACTIONS[action].notifiesBorrower) {
    // Scheduled in this mutation, so the email goes out only if the change
    // is really saved.
    await ctx.scheduler.runAfter(
      0,
      internal.notifications.sendLoanNotification,
      {
        kind: "decided",
        loanId,
      },
    );
  }
  return null;
}

export const createLoan = mutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.string(),
    endDate: v.string(),
  },
  handler: async (ctx, { toolId, startDate, endDate }) => {
    const borrower = await requireUser(ctx);
    const tool = await ctx.db.get("tools", toolId);
    if (tool === null || !tool.isAvailable) {
      throw new ConvexError("This tool is not available to borrow.");
    }
    if (tool.ownerId === borrower._id) {
      throw new ConvexError("You cannot borrow your own tool.");
    }

    const now = Date.now();
    checkLoanDates(startDate, endDate, now);
    if (await isToolBooked(ctx, toolId, { startDate, endDate })) {
      throw new ConvexError("This tool is already lent out on those dates.");
    }

    const loanId = await ctx.db.insert("loans", {
      toolId,
      borrowerId: borrower._id,
      ownerId: tool.ownerId,
      startDate,
      endDate,
      status: "pending",
      createdAt: now,
    });
    // Scheduled inside this mutation, so the owner is told only if the
    // request is really saved.
    await ctx.scheduler.runAfter(
      0,
      internal.notifications.sendLoanNotification,
      {
        kind: "requested",
        loanId,
      },
    );
    return loanId;
  },
});

// The signed-in person's requests, newest first, with each tool's name.
export const listMyRequests = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    const borrower = await requireUser(ctx);
    const result = await ctx.db
      .query("loans")
      .withIndex("by_borrowerId", (q) => q.eq("borrowerId", borrower._id))
      .order("desc")
      .paginate(paginationOpts);

    const page = await Promise.all(
      result.page.map((loan) => toLoanSummary(ctx, loan)),
    );
    return { ...result, page };
  },
});

// Requests for the signed-in person's tools, newest first, with each
// borrower's name.
export const listIncomingRequests = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    const owner = await requireUser(ctx);
    const result = await ctx.db
      .query("loans")
      .withIndex("by_ownerId", (q) => q.eq("ownerId", owner._id))
      .order("desc")
      .paginate(paginationOpts);

    const page = await Promise.all(
      result.page.map(async (loan) => ({
        ...(await toLoanSummary(ctx, loan)),
        borrowerName: await getUserName(ctx, loan.borrowerId),
      })),
    );
    return { ...result, page };
  },
});

// Admin only: every loan, newest first, with both people's names.
export const listAllLoans = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    await requireAdmin(ctx);
    const result = await ctx.db
      .query("loans")
      .order("desc")
      .paginate(paginationOpts);

    const page = await Promise.all(
      result.page.map(async (loan) => ({
        ...(await toLoanSummary(ctx, loan)),
        borrowerName: await getUserName(ctx, loan.borrowerId),
        ownerName: await getUserName(ctx, loan.ownerId),
      })),
    );
    return { ...result, page };
  },
});

const loanIdArgs = { loanId: v.id("loans") };

export const approveLoan = mutation({
  args: loanIdArgs,
  handler: (ctx, { loanId }) => applyLoanAction(ctx, loanId, "approve"),
});

export const declineLoan = mutation({
  args: loanIdArgs,
  handler: (ctx, { loanId }) => applyLoanAction(ctx, loanId, "decline"),
});

export const markLoanReturned = mutation({
  args: loanIdArgs,
  handler: (ctx, { loanId }) => applyLoanAction(ctx, loanId, "markReturned"),
});
