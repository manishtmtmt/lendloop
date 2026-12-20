import type { AuthConfig } from "convex/server";
import { env } from "./_generated/server";

// Tells Convex to accept sign-in tokens issued by our Clerk app only.
export default {
  providers: [
    {
      domain: env.CLERK_JWT_ISSUER_DOMAIN,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
