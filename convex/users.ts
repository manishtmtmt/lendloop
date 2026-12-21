import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { getUser, requireAdmin, requireIdentity } from "./lib/auth";

// Saves the signed-in person the first time they visit, and keeps their name
// and email up to date after that. It takes no arguments, so nobody can send
// a fake name or ask for the admin role.
export const storeUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    if (!identity.email) {
      throw new ConvexError("Your sign-in does not include an email address.");
    }
    const name = identity.name || "Neighbour";
    const email = identity.email;

    const user = await getUser(ctx);
    if (user === null) {
      return await ctx.db.insert("users", {
        clerkId: identity.subject,
        name,
        email,
        role: "user",
        isTrustedLender: false,
      });
    }
    if (user.name !== name || user.email !== email) {
      await ctx.db.patch("users", user._id, { name, email });
    }
    return user._id;
  },
});

// The signed-in person's own details, or null if they are not saved yet.
export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const user = await getUser(ctx);
    if (user === null) {
      return null;
    }
    return {
      _id: user._id,
      name: user.name,
      role: user.role,
      isTrustedLender: user.isTrustedLender,
    };
  },
});

// Admin only: give or remove the Trusted Lender mark.
export const setTrustedLender = mutation({
  args: { userId: v.id("users"), isTrustedLender: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const user = await ctx.db.get("users", args.userId);
    if (user === null) {
      throw new ConvexError("User not found.");
    }
    await ctx.db.patch("users", args.userId, {
      isTrustedLender: args.isTrustedLender,
    });
    return null;
  },
});

// Admin only: everyone, in sign-up order, without their email addresses.
export const listUsers = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    await requireAdmin(ctx);
    const result = await ctx.db.query("users").paginate(paginationOpts);
    return {
      ...result,
      page: result.page.map((user) => ({
        _id: user._id,
        name: user.name,
        role: user.role,
        isTrustedLender: user.isTrustedLender,
      })),
    };
  },
});

// Makes someone an admin. Internal, so it cannot be called from the browser;
// run it from a terminal:
//   npx convex run users:makeAdmin '{"email": "someone@example.com"}'
export const makeAdmin = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();
    if (user === null) {
      throw new ConvexError("No user has that email. Sign in once first.");
    }
    await ctx.db.patch("users", user._id, { role: "admin" });
    return null;
  },
});
