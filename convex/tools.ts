import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { getUser, getUserName, requireAdmin, requireUser } from "./lib/auth";
import {
  declinePendingLoans,
  hasOpenLoan,
  isToolLentOut,
} from "./lib/loanQueries";
import {
  cleanToolDetails,
  toolCategory,
  toolDetailsFields,
} from "./lib/toolDetails";

// Loads a tool, and refuses anyone who does not own it.
async function requireOwnTool(
  ctx: MutationCtx,
  toolId: Id<"tools">,
): Promise<Doc<"tools">> {
  const user = await requireUser(ctx);
  const tool = await ctx.db.get("tools", toolId);
  if (tool === null) {
    throw new ConvexError("Tool not found.");
  }
  if (tool.ownerId !== user._id) {
    throw new ConvexError("You can only change your own tools.");
  }
  return tool;
}

// Public, so it returns only what a signed-out visitor may see. The _id is
// there so that the page can tell two tools with the same name apart, and
// isOwnTool lets the page hide "Request" on the person's own tools.
export const listTools = query({
  args: {
    category: v.optional(toolCategory),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, { category, paginationOpts }) => {
    const user = await getUser(ctx);
    const result = await ctx.db
      .query("tools")
      .withIndex("by_isAvailable_and_category", (q) => {
        const available = q.eq("isAvailable", true);
        return category === undefined
          ? available
          : available.eq("category", category);
      })
      .order("desc")
      .paginate(paginationOpts);

    return {
      ...result,
      page: result.page.map((tool) => ({
        _id: tool._id,
        name: tool.name,
        category: tool.category,
        isOwnTool: user !== null && tool.ownerId === user._id,
      })),
    };
  },
});

// The signed-in person's own tools, newest first.
export const listMyTools = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    const user = await requireUser(ctx);
    return await ctx.db
      .query("tools")
      .withIndex("by_ownerId", (q) => q.eq("ownerId", user._id))
      .order("desc")
      .paginate(paginationOpts);
  },
});

export const createTool = mutation({
  args: toolDetailsFields,
  handler: async (ctx, details) => {
    const user = await requireUser(ctx);
    return await ctx.db.insert("tools", {
      ...cleanToolDetails(details),
      ownerId: user._id,
      isAvailable: true,
      createdAt: Date.now(),
    });
  },
});

export const updateTool = mutation({
  args: {
    toolId: v.id("tools"),
    ...toolDetailsFields,
    isAvailable: v.boolean(),
  },
  handler: async (ctx, { toolId, isAvailable, ...details }) => {
    const tool = await requireOwnTool(ctx, toolId);
    await ctx.db.patch("tools", tool._id, {
      ...cleanToolDetails(details),
      isAvailable,
    });
    return null;
  },
});

export const deleteTool = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, { toolId }) => {
    const tool = await requireOwnTool(ctx, toolId);
    if (await hasOpenLoan(ctx, tool._id)) {
      throw new ConvexError(
        "This tool has an open loan. Finish or decline it before deleting.",
      );
    }
    await ctx.db.delete("tools", tool._id);
    return null;
  },
});

// Admin only: take down any listing. Requests still waiting are declined, but
// a tool that is lent out stays until it comes back, so no loan is lost.
export const removeTool = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, { toolId }) => {
    await requireAdmin(ctx);
    const tool = await ctx.db.get("tools", toolId);
    if (tool === null) {
      throw new ConvexError("Tool not found.");
    }
    if (await isToolLentOut(ctx, tool._id)) {
      throw new ConvexError(
        "This tool is lent out. Remove it after it is returned.",
      );
    }
    await declinePendingLoans(ctx, tool._id);
    await ctx.db.delete("tools", tool._id);
    return null;
  },
});

// Admin only: every tool, newest first, with its owner's name.
export const listAllTools = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    await requireAdmin(ctx);
    const result = await ctx.db
      .query("tools")
      .order("desc")
      .paginate(paginationOpts);
    const page = await Promise.all(
      result.page.map(async (tool) => ({
        _id: tool._id,
        name: tool.name,
        category: tool.category,
        isAvailable: tool.isAvailable,
        ownerName: await getUserName(ctx, tool.ownerId),
      })),
    );
    return { ...result, page };
  },
});
