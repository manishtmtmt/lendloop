import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Id } from "./_generated/dataModel";
import { toDateString } from "./lib/loanDates";
import type { LoanStatus } from "./lib/loanStatus";
import { createSignedHeaders } from "./lib/signedRequests";
import { asha, ben, createTestBackend, signIn } from "./test.setup";

const SECRET = "test-secret";
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days: number) =>
  toDateString(Date.now() + days * MS_PER_DAY);

beforeEach(() => {
  vi.stubEnv("N8N_SHARED_SECRET", SECRET);
});
afterEach(() => {
  vi.unstubAllEnvs();
});

type TestBackend = ReturnType<typeof createTestBackend>;

async function post(
  t: TestBackend,
  path: string,
  data: unknown,
  secret = SECRET,
) {
  const body = JSON.stringify(data);
  return await t.fetch(path, {
    method: "POST",
    headers: await createSignedHeaders(secret, body, Date.now()),
    body,
  });
}

// Ben borrows Asha's drill. Each loan is written straight to the database,
// as if it had been approved earlier.
async function setUp() {
  const t = createTestBackend();
  const owner = await signIn(t, asha);
  const borrower = await signIn(t, ben);
  const toolId = await t.run((ctx) =>
    ctx.db.insert("tools", {
      ownerId: owner.userId,
      name: "Drill",
      category: "Power tools",
      description: "18V cordless drill",
      isAvailable: true,
      createdAt: Date.now(),
    }),
  );
  const addLoan = (endDate: string, status: LoanStatus = "approved") =>
    t.run((ctx) =>
      ctx.db.insert("loans", {
        toolId,
        borrowerId: borrower.userId,
        ownerId: owner.userId,
        startDate: daysFromNow(-10),
        endDate,
        status,
        createdAt: Date.now(),
      }),
    );
  return { t, addLoan };
}

const loanStatus = (t: TestBackend, loanId: Id<"loans">) =>
  t.run(async (ctx) => (await ctx.db.get("loans", loanId))?.status);

test("only approved loans past their last day are listed", async () => {
  const { t, addLoan } = await setUp();
  const overdueId = await addLoan(daysFromNow(-2));
  await addLoan(daysFromNow(0)); // Last day is today: not late yet.
  await addLoan(daysFromNow(-2), "returned");
  await addLoan(daysFromNow(-2), "pending");

  const response = await post(t, "/n8n/overdue-loans", {});
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    loans: [
      {
        eventId: `overdue-reminder:${overdueId}`,
        loanId: overdueId,
        borrowerName: "Ben",
        borrowerEmail: "ben@example.com",
        toolName: "Drill",
        endDate: daysFromNow(-2),
      },
    ],
  });
});

test("listing overdue loans needs a valid signature", async () => {
  const { t, addLoan } = await setUp();
  await addLoan(daysFromNow(-2));
  const response = await post(t, "/n8n/overdue-loans", {}, "wrong-secret");
  expect(response.status).toBe(401);
});

test("the write-back marks the loan overdue, and a repeat changes nothing", async () => {
  const { t, addLoan } = await setUp();
  const loanId = await addLoan(daysFromNow(-2));
  const event = { eventId: `overdue-reminder:${loanId}`, loanId };

  const first = await post(t, "/n8n/reminder-sent", event);
  expect(await first.json()).toEqual({ result: "updated" });
  const reminded = await t.run((ctx) => ctx.db.get("loans", loanId));
  expect(reminded?.status).toBe("overdue");
  expect(reminded?.reminderSentAt).toBeTypeOf("number");

  const repeat = await post(t, "/n8n/reminder-sent", event);
  expect(await repeat.json()).toEqual({ result: "duplicate" });
  const after = await t.run((ctx) => ctx.db.get("loans", loanId));
  expect(after?.reminderSentAt).toBe(reminded?.reminderSentAt);

  // Once reminded, the loan is not listed again, so no second email.
  const list = await post(t, "/n8n/overdue-loans", {});
  expect(await list.json()).toEqual({ loans: [] });
});

test("a loan returned before the write-back stays returned", async () => {
  const { t, addLoan } = await setUp();
  const loanId = await addLoan(daysFromNow(-2), "returned");
  const response = await post(t, "/n8n/reminder-sent", {
    eventId: `overdue-reminder:${loanId}`,
    loanId,
  });
  expect(await response.json()).toEqual({ result: "not-overdue" });
  expect(await loanStatus(t, loanId)).toBe("returned");
});

test("a write-back with a bad signature or missing fields is refused", async () => {
  const { t, addLoan } = await setUp();
  const loanId = await addLoan(daysFromNow(-2));
  const event = { eventId: `overdue-reminder:${loanId}`, loanId };

  const forged = await post(t, "/n8n/reminder-sent", event, "wrong-secret");
  expect(forged.status).toBe(401);
  const incomplete = await post(t, "/n8n/reminder-sent", { loanId });
  expect(incomplete.status).toBe(400);
  const unknown = await post(t, "/n8n/reminder-sent", {
    eventId: "overdue-reminder:x",
    loanId: "not-a-loan-id",
  });
  expect(await unknown.json()).toEqual({ result: "unknown-loan" });
  expect(await loanStatus(t, loanId)).toBe("approved");
});
