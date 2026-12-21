import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { env, httpAction } from "./_generated/server";
import { verifySignedRequest } from "./lib/signedRequests";

const MAX_EVENT_ID_LENGTH = 200;

function jsonResponse(status: number, data: unknown): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

// Every n8n event names itself, so a retried call can be recognised.
function readEventId(body: unknown): string | null {
  if (typeof body !== "object" || body === null || !("eventId" in body)) {
    return null;
  }
  const { eventId } = body;
  return typeof eventId === "string" &&
    eventId.length > 0 &&
    eventId.length <= MAX_EVENT_ID_LENGTH
    ? eventId
    : null;
}

const http = httpRouter();

// n8n calls this to check the connection and the shared secret.
http.route({
  path: "/n8n/ping",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const verified = await verifySignedRequest(
      request,
      env.N8N_SHARED_SECRET,
      Date.now(),
    );
    if (!verified.ok) {
      return jsonResponse(verified.status, { error: verified.error });
    }
    const eventId = readEventId(verified.body);
    if (eventId === null) {
      return jsonResponse(400, { error: "eventId is required." });
    }
    const result = await ctx.runMutation(internal.n8n.recordPing, { eventId });
    return jsonResponse(200, { received: true, ...result });
  }),
});

export default http;
