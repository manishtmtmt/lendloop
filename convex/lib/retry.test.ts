import { expect, test } from "vitest";
import { nextRetryDelay, RETRY_DELAYS_MS } from "./retry";

test("each retry waits longer, then it gives up", () => {
  const delays = RETRY_DELAYS_MS.map((_, index) => nextRetryDelay(index + 1));
  expect(delays).toEqual([...RETRY_DELAYS_MS]);
  expect([...delays].sort((a, b) => (a ?? 0) - (b ?? 0))).toEqual(delays);
  expect(nextRetryDelay(RETRY_DELAYS_MS.length + 1)).toBeNull();
});
