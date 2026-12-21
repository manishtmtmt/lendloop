// Reads the quick tunnel's public address from Docker and saves it in Convex
// as N8N_BASE_URL, so that Convex can call n8n's webhooks.
// Run after `docker compose up -d`: npm run n8n:connect
import { execSync } from "node:child_process";

const TUNNEL_URL = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/g;
const ATTEMPTS = 15;
const WAIT_MS = 2000;

// The commands are fixed text, and the URL has already matched TUNNEL_URL,
// so nothing untrusted reaches the shell.
function run(command) {
  return execSync(command, { encoding: "utf8" });
}

function findTunnelUrl() {
  const logs = run("docker compose logs tunnel");
  const matches = logs.match(TUNNEL_URL);
  // The newest address wins, in case the tunnel has restarted.
  return matches?.at(-1) ?? null;
}

async function waitForTunnelUrl() {
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    const url = findTunnelUrl();
    if (url !== null) {
      return url;
    }
    await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
  }
  throw new Error(
    "No tunnel address found. Is it running? Try: docker compose up -d",
  );
}

const url = await waitForTunnelUrl();
run(`npx convex env set N8N_BASE_URL ${url}`);
console.log(`Convex will reach n8n at ${url}`);
