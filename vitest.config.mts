import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Close to the environment that Convex functions run in.
    environment: "edge-runtime",
    include: ["convex/**/*.test.ts"],
    // convex-test loads our functions with a Vite feature, so Vite must process it.
    server: { deps: { inline: ["convex-test"] } },
  },
});
