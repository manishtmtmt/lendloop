import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getUser, requireAdmin } from "./lib/auth";

// Saves the signed-in person the first time they visit, and keeps their name
// and email up to date after that. It takes no arguments, so nobody can send
// a fake name or ask for the admin role.
export const storeUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) {
      throw new ConvexError("You must be signed in to do this.");
    }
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
