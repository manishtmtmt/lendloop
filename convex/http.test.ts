import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  createSignedHeaders,
  MAX_CLOCK_SKEW_MS,
  SIGNATURE_HEADER,
} from "./lib/signedRequests";
import { createTestBackend } from "./test.setup";

const SECRET = "test-secret";

beforeEach(() => {
  vi.stubEnv("N8N_SHARED_SECRET", SECRET);
});
afterEach(() => {
  vi.unstubAllEnvs();
});

async function sendPing(
  t: ReturnType<typeof createTestBackend>,
  body: string,
  options: { secret?: string; sentAt?: number } = {},
) {
  const headers = await createSignedHeaders(
    options.secret ?? SECRET,
    body,
    options.sentAt ?? Date.now(),
  );
  return await t.fetch("/n8n/ping", { method: "POST", headers, body });
}

const countEvents = (t: ReturnType<typeof createTestBackend>) =>
  t.run(async (ctx) => (await ctx.db.query("processedEvents").take(10)).length);

test("a correctly signed request is accepted and recorded", async () => {
  const t = createTestBackend();
  const response = await sendPing(t, JSON.stringify({ eventId: "ping-1" }));

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ received: true, duplicate: false });
  expect(await countEvents(t)).toBe(1);
});

test("the same event sent twice is recorded once", async () => {
  const t = createTestBackend();
  const body = JSON.stringify({ eventId: "ping-1" });
  await sendPing(t, body);
  const repeat = await sendPing(t, body);

  expect(await repeat.json()).toEqual({ received: true, duplicate: true });
  expect(await countEvents(t)).toBe(1);
});

test("a request signed with the wrong secret is refused", async () => {
  const t = createTestBackend();
  const response = await sendPing(t, JSON.stringify({ eventId: "ping-1" }), {
    secret: "wrong-secret",
  });

  expect(response.status).toBe(401);
  expect(await countEvents(t)).toBe(0);
});

test("a body changed after signing is refused", async () => {
  const t = createTestBackend();
  const headers = await createSignedHeaders(
    SECRET,
    JSON.stringify({ eventId: "ping-1" }),
    Date.now(),
  );
  const response = await t.fetch("/n8n/ping", {
    method: "POST",
    headers,
    body: JSON.stringify({ eventId: "ping-2" }),
  });

  expect(response.status).toBe(401);
  expect(await countEvents(t)).toBe(0);
});

test("a request without a signature is refused", async () => {
  const t = createTestBackend();
  const response = await t.fetch("/n8n/ping", {
    method: "POST",
    body: JSON.stringify({ eventId: "ping-1" }),
  });
  expect(response.status).toBe(401);
});

test("a malformed signature is refused", async () => {
  const t = createTestBackend();
  const body = JSON.stringify({ eventId: "ping-1" });
  const headers = await createSignedHeaders(SECRET, body, Date.now());
  headers[SIGNATURE_HEADER] = "sha256=not-hex";
  const response = await t.fetch("/n8n/ping", {
    method: "POST",
    headers,
    body,
  });
  expect(response.status).toBe(401);
});

test("an old request is refused, so it cannot be replayed later", async () => {
  const t = createTestBackend();
  const response = await sendPing(t, JSON.stringify({ eventId: "ping-1" }), {
    sentAt: Date.now() - MAX_CLOCK_SKEW_MS - 1000,
  });

  expect(response.status).toBe(401);
  expect(await response.json()).toEqual({ error: "Signature has expired." });
});

test("a signed request without an eventId is refused", async () => {
  const t = createTestBackend();
  const response = await sendPing(t, JSON.stringify({ hello: "world" }));
  expect(response.status).toBe(400);
  expect(await countEvents(t)).toBe(0);
});
