import { convexTest } from "convex-test";
import { api } from "./_generated/api";
import schema from "./schema";

// Two made-up people, shared by all the tests.
export const asha = {
  subject: "clerk_asha",
  name: "Asha",
  email: "asha@example.com",
};
export const ben = {
  subject: "clerk_ben",
  name: "Ben",
  email: "ben@example.com",
};

export function createTestBackend() {
  return convexTest(schema);
}

type TestBackend = ReturnType<typeof createTestBackend>;

// Signs a person in and saves them, as the app does on their first visit.
export async function signIn(t: TestBackend, identity: typeof asha) {
  const session = t.withIdentity(identity);
  const userId = await session.mutation(api.users.storeUser, {});
  return { session, userId };
}
