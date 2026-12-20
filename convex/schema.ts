import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { toolDetailsFields } from "./lib/toolDetails";

export default defineSchema({
  // One row per person, linked to their Clerk account by clerkId.
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    role: v.union(v.literal("user"), v.literal("admin")),
    isTrustedLender: v.boolean(),
  }).index("by_clerkId", ["clerkId"]),

  // Tools that people offer to lend.
  tools: defineTable({
    ownerId: v.id("users"),
    ...toolDetailsFields,
    isAvailable: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_ownerId", ["ownerId"])
    // Serves the public list, with or without a category filter.
    .index("by_isAvailable_and_category", ["isAvailable", "category"]),

  // A request to borrow a tool, from pending through to returned.
  loans: defineTable({
    toolId: v.id("tools"),
    borrowerId: v.id("users"),
    // Copied from the tool so "Incoming requests" needs only one lookup.
    ownerId: v.id("users"),
    // Calendar days as "YYYY-MM-DD". This format also sorts by date.
    startDate: v.string(),
    endDate: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("declined"),
      v.literal("returned"),
      v.literal("overdue"),
    ),
    reminderSentAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_toolId_and_status", ["toolId", "status"])
    .index("by_borrowerId", ["borrowerId"])
    .index("by_ownerId", ["ownerId"])
    // Lets the daily reminder find approved loans past their end date.
    .index("by_status_and_endDate", ["status", "endDate"]),

  // Events already handled, so a retry from n8n is not applied twice.
  processedEvents: defineTable({
    eventId: v.string(),
    type: v.string(),
    processedAt: v.number(),
  }).index("by_eventId", ["eventId"]),
});
