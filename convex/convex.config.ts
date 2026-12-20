import { defineApp } from "convex/server";
import { v } from "convex/values";

// Lists the environment variables our backend needs, so a deploy fails early
// if one is missing.
const app = defineApp({
  env: {
    CLERK_JWT_ISSUER_DOMAIN: v.string(),
  },
});

export default app;
