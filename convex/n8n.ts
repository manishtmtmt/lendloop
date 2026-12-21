import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { recordEventOnce } from "./lib/processedEvents";

// A signed test call from n8n. It changes nothing except the event log, so
// it proves the connection and the signature without touching any loan.
export const recordPing = internalMutation({
  args: { eventId: v.string() },
  handler: async (ctx, { eventId }) => {
    const isNew = await recordEventOnce(ctx, { eventId, type: "ping" });
    return { duplicate: !isNew };
  },
});
