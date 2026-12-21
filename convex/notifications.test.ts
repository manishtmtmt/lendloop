import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { isValidSignature } from "./lib/hmac";
import { toDateString } from "./lib/loanDates";
import { SIGNATURE_HEADER, TIMESTAMP_HEADER } from "./lib/signedRequests";
import { LOAN_REQUESTED_PATH } from "./notifications";
import { asha, ben, createTestBackend, signIn } from "./test.setup";

const SECRET = "test-secret";
const N8N_BASE_URL = "https://n8n.example.test";
const tomorrow = toDateString(Date.now() + 24 * 60 * 60 * 1000);

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("N8N_SHARED_SECRET", SECRET);
  vi.stubEnv("N8N_BASE_URL", N8N_BASE_URL);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// Ben asks to borrow Asha's drill.
async function createRequest() {
  const t = createTestBackend();
  const owner = await signIn(t, asha);
  const borrower = await signIn(t, ben);
  const toolId = await owner.session.mutation(api.tools.createTool, {
    name: "Drill",
    category: "Power tools",
    description: "18V cordless drill",
  });
  const loanId = await borrower.session.mutation(api.loans.createLoan, {
    toolId,
    startDate: tomorrow,
    endDate: tomorrow,
  });
  return { t, loanId };
}

test("a new request schedules one notification", async () => {
  const { t } = await createRequest();
  const scheduled = await t.run((ctx) =>
    ctx.db.system.query("_scheduled_functions").take(10),
  );
  expect(scheduled.map((job) => job.name)).toEqual([
    "notifications:notifyLoanRequested",
  ]);
});

test("the payload has only what the email needs", async () => {
  const { t, loanId } = await createRequest();
  const payload = await t.query(
    internal.notifications.getLoanRequestedPayload,
    { loanId },
  );
  expect(payload).toEqual({
    eventId: `loan-requested:${loanId}`,
    ownerName: "Asha",
    ownerEmail: "asha@example.com",
    borrowerName: "Ben",
    toolName: "Drill",
    startDate: tomorrow,
    endDate: tomorrow,
  });
});

test("n8n receives a correctly signed payload", async () => {
  const { t, loanId } = await createRequest();
  const fetchMock = vi.fn(async () => new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);

  await t.action(internal.notifications.notifyLoanRequested, { loanId });

  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, init] = fetchMock.mock.calls[0] as unknown as [
    string,
    { headers: Record<string, string>; body: string },
  ];
  expect(url).toBe(`${N8N_BASE_URL}${LOAN_REQUESTED_PATH}`);
  const { payload } = JSON.parse(init.body) as { payload: string };
  expect(JSON.parse(payload)).toMatchObject({ toolName: "Drill" });
  expect(
    await isValidSignature(
      SECRET,
      init.headers[TIMESTAMP_HEADER],
      payload,
      init.headers[SIGNATURE_HEADER].replace("sha256=", ""),
    ),
  ).toBe(true);
});

test("a refusal from n8n is reported as an error", async () => {
  const { t, loanId } = await createRequest();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(null, { status: 401 })),
  );
  await expect(
    t.action(internal.notifications.notifyLoanRequested, { loanId }),
  ).rejects.toThrow("n8n answered 401");
});
