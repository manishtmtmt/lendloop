import { expect, test } from "vitest";
import { api } from "./_generated/api";
import { MAX_TOOL_NAME_LENGTH } from "./lib/toolDetails";
import { asha, ben, createTestBackend, signIn } from "./test.setup";

const drill = {
  name: "Drill",
  category: "Power tools",
  description: "18V cordless drill",
} as const;
const rake = {
  name: "Rake",
  category: "Garden",
  description: "Leaf rake",
} as const;
const firstPage = { paginationOpts: { numItems: 10, cursor: null } };

test("a new tool belongs to the person who created it", async () => {
  const t = createTestBackend();
  const { session, userId } = await signIn(t, asha);
  await session.mutation(api.tools.createTool, { ...drill, name: "  Drill " });

  const { page } = await session.query(api.tools.listMyTools, firstPage);
  expect(page).toHaveLength(1);
  expect(page[0]).toMatchObject({
    ...drill,
    ownerId: userId,
    isAvailable: true,
  });
});

test("a signed-out visitor cannot create, change or list their own tools", async () => {
  const t = createTestBackend();
  const { session } = await signIn(t, asha);
  const toolId = await session.mutation(api.tools.createTool, drill);

  const attempts = [
    t.mutation(api.tools.createTool, drill),
    t.mutation(api.tools.updateTool, { toolId, ...rake, isAvailable: true }),
    t.mutation(api.tools.deleteTool, { toolId }),
    t.query(api.tools.listMyTools, firstPage),
  ];
  for (const attempt of attempts) {
    await expect(attempt).rejects.toThrow("You must be signed in");
  }
});

test("only the owner can edit or delete a tool", async () => {
  const t = createTestBackend();
  const owner = await signIn(t, asha);
  const other = await signIn(t, ben);
  const toolId = await owner.session.mutation(api.tools.createTool, drill);
  const changes = { toolId, ...rake, isAvailable: false };

  await expect(
    other.session.mutation(api.tools.updateTool, changes),
  ).rejects.toThrow("You can only change your own tools");
  await expect(
    other.session.mutation(api.tools.deleteTool, { toolId }),
  ).rejects.toThrow("You can only change your own tools");
  expect(await t.run((ctx) => ctx.db.get("tools", toolId))).toMatchObject(
    drill,
  );

  await owner.session.mutation(api.tools.updateTool, changes);
  expect(await t.run((ctx) => ctx.db.get("tools", toolId))).toMatchObject({
    ...rake,
    isAvailable: false,
  });

  await owner.session.mutation(api.tools.deleteTool, { toolId });
  expect(await t.run((ctx) => ctx.db.get("tools", toolId))).toBeNull();
});

test("the public list shows only the name and category", async () => {
  const t = createTestBackend();
  const { session } = await signIn(t, asha);
  const toolId = await session.mutation(api.tools.createTool, drill);

  const { page } = await t.query(api.tools.listTools, firstPage);
  expect(page).toEqual([
    {
      _id: toolId,
      name: drill.name,
      category: drill.category,
      isOwnTool: false,
    },
  ]);
});

test("the public list hides unavailable tools and filters by category", async () => {
  const t = createTestBackend();
  const { session } = await signIn(t, asha);
  await session.mutation(api.tools.createTool, rake);
  const toolId = await session.mutation(api.tools.createTool, drill);

  const garden = await t.query(api.tools.listTools, {
    ...firstPage,
    category: "Garden",
  });
  expect(garden.page.map((tool) => tool.name)).toEqual(["Rake"]);

  await session.mutation(api.tools.updateTool, {
    toolId,
    ...drill,
    isAvailable: false,
  });
  const all = await t.query(api.tools.listTools, firstPage);
  expect(all.page.map((tool) => tool.name)).toEqual(["Rake"]);
});

test("an empty or too long name is refused", async () => {
  const t = createTestBackend();
  const { session } = await signIn(t, asha);

  await expect(
    session.mutation(api.tools.createTool, { ...drill, name: "   " }),
  ).rejects.toThrow("Name is required");
  await expect(
    session.mutation(api.tools.createTool, {
      ...drill,
      name: "x".repeat(MAX_TOOL_NAME_LENGTH + 1),
    }),
  ).rejects.toThrow("Name can have at most");
});
