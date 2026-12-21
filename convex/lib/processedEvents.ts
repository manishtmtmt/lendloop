import type { MutationCtx } from "../_generated/server";

// Records an event the first time it arrives. Returns false if it was seen
// before, so the caller skips the change and a retry from n8n counts once.
// It runs inside the caller's mutation, so the check and the change are saved
// together or not at all.
export async function recordEventOnce(
  ctx: MutationCtx,
  event: { eventId: string; type: string },
): Promise<boolean> {
  const existing = await ctx.db
    .query("processedEvents")
    .withIndex("by_eventId", (q) => q.eq("eventId", event.eventId))
    .unique();
  if (existing !== null) {
    return false;
  }
  await ctx.db.insert("processedEvents", {
    ...event,
    processedAt: Date.now(),
  });
  return true;
}
