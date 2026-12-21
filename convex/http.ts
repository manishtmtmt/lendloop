import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { env, httpAction, type ActionCtx } from "./_generated/server";
import { toDateString } from "./lib/loanDates";
import { verifySignedRequest } from "./lib/signedRequests";

const MAX_ID_LENGTH = 200;

function jsonResponse(status: number, data: unknown): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

// A short string field from the JSON body, or null if it is missing.
function readIdField(body: unknown, field: string): string | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const value: unknown = Object.getOwnPropertyDescriptor(body, field)?.value;
  return typeof value === "string" &&
    value.length > 0 &&
    value.length <= MAX_ID_LENGTH
    ? value
    : null;
}

// Every n8n route checks the signature first, so a handler only ever sees a
// body that really came from n8n.
function signedRoute(
  handle: (ctx: ActionCtx, body: unknown) => Promise<Response>,
) {
  return httpAction(async (ctx, request) => {
    const verified = await verifySignedRequest(
      request,
      env.N8N_SHARED_SECRET,
      Date.now(),
    );
    if (!verified.ok) {
      return jsonResponse(verified.status, { error: verified.error });
    }
    return await handle(ctx, verified.body);
  });
}

const http = httpRouter();

// n8n calls this to check the connection and the shared secret.
http.route({
  path: "/n8n/ping",
  method: "POST",
  handler: signedRoute(async (ctx, body) => {
    const eventId = readIdField(body, "eventId");
    if (eventId === null) {
      return jsonResponse(400, { error: "eventId is required." });
    }
    const result = await ctx.runMutation(internal.n8n.recordPing, { eventId });
    return jsonResponse(200, { received: true, ...result });
  }),
});

// Workflow 2 reads the loans to remind. POST, so that it is signed like
// every other call.
http.route({
  path: "/n8n/overdue-loans",
  method: "POST",
  handler: signedRoute(async (ctx) => {
    const loans = await ctx.runQuery(internal.reminders.listOverdueLoans, {
      today: toDateString(Date.now()),
    });
    return jsonResponse(200, { loans });
  }),
});

// Workflow 2 reports each reminder it sent.
http.route({
  path: "/n8n/reminder-sent",
  method: "POST",
  handler: signedRoute(async (ctx, body) => {
    const eventId = readIdField(body, "eventId");
    const loanId = readIdField(body, "loanId");
    if (eventId === null || loanId === null) {
      return jsonResponse(400, { error: "eventId and loanId are required." });
    }
    const outcome = await ctx.runMutation(
      internal.reminders.recordReminderSent,
      { eventId, loanId },
    );
    return jsonResponse(200, outcome);
  }),
});

export default http;
