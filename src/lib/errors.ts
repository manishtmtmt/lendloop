import { ConvexError } from "convex/values";

// The message to show for a failed request. Our Convex functions throw
// ConvexError with a message meant for people; anything else gets the fallback.
export function getErrorMessage(cause: unknown, fallback: string): string {
  if (cause instanceof ConvexError && typeof cause.data === "string") {
    return cause.data;
  }
  return fallback;
}
