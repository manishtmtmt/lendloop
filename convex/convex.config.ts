import { defineApp } from "convex/server";
import { v } from "convex/values";

// Lists the environment variables our backend needs, so a deploy fails early
// if one is missing.
const app = defineApp({
  env: {
    CLERK_JWT_ISSUER_DOMAIN: v.string(),
    // Signs every request between Convex and n8n, in both directions.
    N8N_SHARED_SECRET: v.string(),
  },
});

export default app;
