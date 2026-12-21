import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

const SIGN_IN_REQUIRED = "You must be signed in to do this.";

// The verified sign-in token. Use this only where the person may not have a
// row in `users` yet; everything else should use requireUser.
export async function requireIdentity(ctx: QueryCtx | MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (identity === null) {
    throw new ConvexError(SIGN_IN_REQUIRED);
  }
  return identity;
}

// The signed-in person's row in `users`, or null if there is none.
// The id comes from the verified sign-in token, never from the browser.
export async function getUser(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (identity === null) {
    return null;
  }
  return await ctx.db
    .query("users")
    .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
    .unique();
}

// Use at the top of any function that needs a signed-in user.
export async function requireUser(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<"users">> {
  const user = await getUser(ctx);
  if (user === null) {
    throw new ConvexError(SIGN_IN_REQUIRED);
  }
  return user;
}

// Use at the top of any function that only admins may call.
export async function requireAdmin(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (user.role !== "admin") {
    throw new ConvexError("Only an admin can do this.");
  }
  return user;
}

// A person's name for lists, so that pages never receive whole user records.
export async function getUserName(
  ctx: QueryCtx,
  userId: Id<"users">,
): Promise<string> {
  const user = await ctx.db.get("users", userId);
  return user?.name ?? "Unknown neighbour";
}
