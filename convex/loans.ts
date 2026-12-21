import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireUser } from "./lib/auth";
import { checkLoanDates } from "./lib/loanDates";
import { isToolBooked } from "./lib/loanQueries";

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

    return await ctx.db.insert("loans", {
      toolId,
      borrowerId: borrower._id,
      ownerId: tool.ownerId,
      startDate,
      endDate,
      status: "pending",
      createdAt: now,
    });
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
      result.page.map(async (loan) => {
        const tool = await ctx.db.get("tools", loan.toolId);
        return {
          _id: loan._id,
          toolName: tool?.name ?? "Deleted tool",
          startDate: loan.startDate,
          endDate: loan.endDate,
          status: loan.status,
        };
      }),
    );
    return { ...result, page };
  },
});
