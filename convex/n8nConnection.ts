import { env, internalAction } from "./_generated/server";

// Run from a terminal to check that Convex, in the cloud, can reach n8n:
//   npx convex run n8nConnection:checkN8nConnection
export const checkN8nConnection = internalAction({
  args: {},
  handler: async () => {
    const response = await fetch(`${env.N8N_BASE_URL}/healthz`);
    return { reachable: response.ok, status: response.status };
  },
});
