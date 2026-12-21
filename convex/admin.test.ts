import { expect, test } from "vitest";
import { api, internal } from "./_generated/api";
import { toDateString } from "./lib/loanDates";
import { asha, ben, createTestBackend, signIn } from "./test.setup";

// Rules for the admin page. Each one is checked in Convex, so they hold even
// if someone calls the functions without the page.

const firstPage = { paginationOpts: { numItems: 10, cursor: null } };
const drill = {
  name: "Drill",
  category: "Power tools",
  description: "18V cordless drill",
} as const;
const tomorrow = toDateString(Date.now() + 24 * 60 * 60 * 1000);

// Asha is the admin. Ben owns a drill, and Carol has asked to borrow it.
async function setUp() {
  const t = createTestBackend();
  const admin = await signIn(t, asha);
  await t.mutation(internal.users.makeAdmin, { email: asha.email });
  const owner = await signIn(t, ben);
  const borrower = await signIn(t, {
    subject: "clerk_carol",
    name: "Carol",
    email: "carol@example.com",
  });
  const toolId = await owner.session.mutation(api.tools.createTool, drill);
  const loanId = await borrower.session.mutation(api.loans.createLoan, {
    toolId,
    startDate: tomorrow,
    endDate: tomorrow,
  });
  return { t, admin, owner, borrower, toolId, loanId };
}

test("makeAdmin gives the admin role, and needs a saved user", async () => {
  const { t, admin } = await setUp();
  expect((await t.run((ctx) => ctx.db.get("users", admin.userId)))?.role).toBe(
    "admin",
  );
  await expect(
    t.mutation(internal.users.makeAdmin, { email: "nobody@example.com" }),
  ).rejects.toThrow("No user has that email");
});

test("people who are not admins cannot use any admin function", async () => {
  const { t, owner, toolId } = await setUp();
  const attempts = [
    owner.session.mutation(api.tools.removeTool, { toolId }),
    owner.session.query(api.tools.listAllTools, firstPage),
    owner.session.query(api.loans.listAllLoans, firstPage),
    owner.session.query(api.users.listUsers, firstPage),
  ];
  for (const attempt of attempts) {
    await expect(attempt).rejects.toThrow("Only an admin can do this");
  }
  await expect(t.query(api.users.listUsers, firstPage)).rejects.toThrow(
    "You must be signed in",
  );
});

test("an admin sees all tools, loans and users, without emails", async () => {
  const { admin } = await setUp();
  const tools = await admin.session.query(api.tools.listAllTools, firstPage);
  expect(tools.page).toEqual([
    expect.objectContaining({ name: "Drill", ownerName: "Ben" }),
  ]);

  const loans = await admin.session.query(api.loans.listAllLoans, firstPage);
  expect(loans.page).toEqual([
    expect.objectContaining({
      toolName: "Drill",
      borrowerName: "Carol",
      ownerName: "Ben",
      status: "pending",
    }),
  ]);

  const users = await admin.session.query(api.users.listUsers, firstPage);
  expect(users.page.map((user) => user.name)).toEqual(["Asha", "Ben", "Carol"]);
  expect(users.page[0]).not.toHaveProperty("email");
});

test("an admin can remove any listing, and its pending requests are declined", async () => {
  const { t, admin, toolId, loanId } = await setUp();
  await admin.session.mutation(api.tools.removeTool, { toolId });

  expect(await t.run((ctx) => ctx.db.get("tools", toolId))).toBeNull();
  expect((await t.run((ctx) => ctx.db.get("loans", loanId)))?.status).toBe(
    "declined",
  );
});

test("an admin cannot remove a tool that is lent out", async () => {
  const { t, admin, owner, toolId, loanId } = await setUp();
  await owner.session.mutation(api.loans.approveLoan, { loanId });

  await expect(
    admin.session.mutation(api.tools.removeTool, { toolId }),
  ).rejects.toThrow("This tool is lent out");
  expect(await t.run((ctx) => ctx.db.get("tools", toolId))).not.toBeNull();
});
