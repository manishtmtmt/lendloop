import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const asha = { subject: "clerk_asha", name: "Asha", email: "asha@example.com" };
const ben = { subject: "clerk_ben", name: "Ben", email: "ben@example.com" };

test("a new person is saved once, with the role user", async () => {
  const t = convexTest(schema);
  const first = await t.withIdentity(asha).mutation(api.users.storeUser, {});
  const second = await t.withIdentity(asha).mutation(api.users.storeUser, {});
  expect(second).toBe(first);

  const users = await t.run((ctx) => ctx.db.query("users").take(10));
  expect(users).toHaveLength(1);
  expect(users[0]).toMatchObject({ role: "user", isTrustedLender: false });
});

test("signing in again updates the name but keeps the role", async () => {
  const t = convexTest(schema);
  const id = await t.withIdentity(asha).mutation(api.users.storeUser, {});
  await t.run((ctx) => ctx.db.patch("users", id, { role: "admin" }));
  await t
    .withIdentity({ ...asha, name: "Asha K" })
    .mutation(api.users.storeUser, {});

  const user = await t.run((ctx) => ctx.db.get("users", id));
  expect(user).toMatchObject({ name: "Asha K", role: "admin" });
});

test("a signed-out visitor is refused", async () => {
  const t = convexTest(schema);
  const id = await t.withIdentity(asha).mutation(api.users.storeUser, {});

  await expect(t.mutation(api.users.storeUser, {})).rejects.toThrow(
    "You must be signed in",
  );
  await expect(
    t.mutation(api.users.setTrustedLender, {
      userId: id,
      isTrustedLender: true,
    }),
  ).rejects.toThrow("You must be signed in");
  expect(await t.query(api.users.getCurrentUser, {})).toBeNull();
});

test("a normal user cannot call an admin function", async () => {
  const t = convexTest(schema);
  const id = await t.withIdentity(asha).mutation(api.users.storeUser, {});

  await expect(
    t.withIdentity(asha).mutation(api.users.setTrustedLender, {
      userId: id,
      isTrustedLender: true,
    }),
  ).rejects.toThrow("Only an admin can do this");

  const user = await t.run((ctx) => ctx.db.get("users", id));
  expect(user?.isTrustedLender).toBe(false);
});

test("an admin can mark someone as a Trusted Lender", async () => {
  const t = convexTest(schema);
  const adminId = await t.withIdentity(asha).mutation(api.users.storeUser, {});
  const benId = await t.withIdentity(ben).mutation(api.users.storeUser, {});
  await t.run((ctx) => ctx.db.patch("users", adminId, { role: "admin" }));

  await t.withIdentity(asha).mutation(api.users.setTrustedLender, {
    userId: benId,
    isTrustedLender: true,
  });

  const updated = await t.run((ctx) => ctx.db.get("users", benId));
  expect(updated?.isTrustedLender).toBe(true);
});
