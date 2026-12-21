import { expect, test } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { LoanStatus } from "./lib/loanStatus";
import { MAX_LOAN_DAYS, toDateString } from "./lib/loanDates";
import { asha, ben, createTestBackend, signIn } from "./test.setup";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const drill = {
  name: "Drill",
  category: "Power tools",
  description: "18V cordless drill",
} as const;
const firstPage = { paginationOpts: { numItems: 10, cursor: null } };

function daysFromNow(days: number): string {
  return toDateString(Date.now() + days * MS_PER_DAY);
}

// Asha owns a drill, and Ben is signed in to borrow it.
async function setUp() {
  const t = createTestBackend();
  const owner = await signIn(t, asha);
  const borrower = await signIn(t, ben);
  const toolId = await owner.session.mutation(api.tools.createTool, drill);
  return { t, owner, borrower, toolId };
}

// Writes a loan straight into the database, as steps 12 and 17 will.
async function insertLoan(
  t: ReturnType<typeof createTestBackend>,
  loan: {
    toolId: Id<"tools">;
    borrowerId: Id<"users">;
    ownerId: Id<"users">;
    startDate: string;
    endDate: string;
    status: LoanStatus;
  },
) {
  return await t.run((ctx) =>
    ctx.db.insert("loans", { ...loan, createdAt: Date.now() }),
  );
}

test("a borrower can request a tool and see it in My requests", async () => {
  const { t, owner, borrower, toolId } = await setUp();
  const dates = { startDate: daysFromNow(1), endDate: daysFromNow(3) };
  const loanId = await borrower.session.mutation(api.loans.createLoan, {
    toolId,
    ...dates,
  });

  const { page } = await borrower.session.query(
    api.loans.listMyRequests,
    firstPage,
  );
  expect(page).toEqual([
    { _id: loanId, toolName: "Drill", ...dates, status: "pending" },
  ]);
  expect(await t.run((ctx) => ctx.db.get("loans", loanId))).toMatchObject({
    borrowerId: borrower.userId,
    ownerId: owner.userId,
  });
});

test("a signed-out visitor cannot request a tool or list requests", async () => {
  const { t, toolId } = await setUp();
  await expect(
    t.mutation(api.loans.createLoan, {
      toolId,
      startDate: daysFromNow(1),
      endDate: daysFromNow(2),
    }),
  ).rejects.toThrow("You must be signed in");
  await expect(t.query(api.loans.listMyRequests, firstPage)).rejects.toThrow(
    "You must be signed in",
  );
});

test("nobody can borrow their own tool", async () => {
  const { owner, toolId } = await setUp();
  await expect(
    owner.session.mutation(api.loans.createLoan, {
      toolId,
      startDate: daysFromNow(1),
      endDate: daysFromNow(2),
    }),
  ).rejects.toThrow("You cannot borrow your own tool");
});

test("a hidden tool cannot be requested", async () => {
  const { owner, borrower, toolId } = await setUp();
  await owner.session.mutation(api.tools.updateTool, {
    toolId,
    ...drill,
    isAvailable: false,
  });
  await expect(
    borrower.session.mutation(api.loans.createLoan, {
      toolId,
      startDate: daysFromNow(1),
      endDate: daysFromNow(2),
    }),
  ).rejects.toThrow("not available to borrow");
});

test.each([
  ["not a date", "tomorrow", daysFromNow(2), "must be a real date"],
  ["an impossible day", "2099-02-30", "2099-03-02", "must be a real date"],
  ["in the past", daysFromNow(-3), daysFromNow(1), "cannot be in the past"],
  ["backwards", daysFromNow(5), daysFromNow(2), "on or after the start date"],
  [
    "too long",
    daysFromNow(1),
    daysFromNow(MAX_LOAN_DAYS + 1),
    `at most ${MAX_LOAN_DAYS} days`,
  ],
])("dates that are %s are refused", async (_, startDate, endDate, error) => {
  const { borrower, toolId } = await setUp();
  await expect(
    borrower.session.mutation(api.loans.createLoan, {
      toolId,
      startDate,
      endDate,
    }),
  ).rejects.toThrow(error);
});

test("a request may start today", async () => {
  const { borrower, toolId } = await setUp();
  await expect(
    borrower.session.mutation(api.loans.createLoan, {
      toolId,
      startDate: daysFromNow(0),
      endDate: daysFromNow(0),
    }),
  ).resolves.toBeDefined();
});

test("a request that overlaps an approved loan is refused", async () => {
  const { t, owner, borrower, toolId } = await setUp();
  const carol = await signIn(t, {
    subject: "clerk_carol",
    name: "Carol",
    email: "carol@example.com",
  });
  await insertLoan(t, {
    toolId,
    borrowerId: carol.userId,
    ownerId: owner.userId,
    startDate: daysFromNow(5),
    endDate: daysFromNow(8),
    status: "approved",
  });
  const request = (startDate: string, endDate: string) =>
    borrower.session.mutation(api.loans.createLoan, {
      toolId,
      startDate,
      endDate,
    });

  // Ends on the first booked day, and starts on the last one.
  await expect(request(daysFromNow(3), daysFromNow(5))).rejects.toThrow(
    "already lent out",
  );
  await expect(request(daysFromNow(8), daysFromNow(10))).rejects.toThrow(
    "already lent out",
  );
  // Days next to the booking are free.
  await expect(request(daysFromNow(1), daysFromNow(4))).resolves.toBeDefined();
  await expect(request(daysFromNow(9), daysFromNow(10))).resolves.toBeDefined();
});

test("a pending request does not block other requests", async () => {
  const { t, borrower, toolId } = await setUp();
  const carol = await signIn(t, {
    subject: "clerk_carol",
    name: "Carol",
    email: "carol@example.com",
  });
  const dates = { toolId, startDate: daysFromNow(1), endDate: daysFromNow(2) };
  await borrower.session.mutation(api.loans.createLoan, dates);
  await expect(
    carol.session.mutation(api.loans.createLoan, dates),
  ).resolves.toBeDefined();
});

test("a tool with an open loan cannot be deleted", async () => {
  const { t, owner, borrower, toolId } = await setUp();
  const loanId = await borrower.session.mutation(api.loans.createLoan, {
    toolId,
    startDate: daysFromNow(1),
    endDate: daysFromNow(2),
  });

  await expect(
    owner.session.mutation(api.tools.deleteTool, { toolId }),
  ).rejects.toThrow("This tool has an open loan");

  await t.run((ctx) => ctx.db.patch("loans", loanId, { status: "declined" }));
  await owner.session.mutation(api.tools.deleteTool, { toolId });
  expect(await t.run((ctx) => ctx.db.get("tools", toolId))).toBeNull();
});
