// How long to wait before each retry of a call to n8n. Growing waits give a
// restarting n8n or tunnel time to come back without flooding it.
export const RETRY_DELAYS_MS = [
  30 * 1000,
  2 * 60 * 1000,
  10 * 60 * 1000,
  60 * 60 * 1000,
] as const;

// The wait before the next try, or null when it is time to give up.
// `attempt` counts from 1 for the first try.
export function nextRetryDelay(attempt: number): number | null {
  return RETRY_DELAYS_MS[attempt - 1] ?? null;
}
