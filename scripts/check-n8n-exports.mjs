// Fails if an exported workflow in n8n/ could hold a secret. Workflows may
// only name their credentials (id and name) and read values through $env.
//   npm run check:n8n
import { readdirSync, readFileSync, existsSync } from "node:fs";

const FOLDER = "n8n";
// Keys that only ever hold secret values.
const SECRET_KEYS = new Set([
  "password",
  "hmacSecret",
  "apiKey",
  "accessToken",
  "token",
]);
// Keys that describe the n8n owner or project, not the workflow.
const PRIVATE_KEYS = new Set(["shared", "owner", "homeProject", "projectId"]);
// Example addresses are fine; any other email address is personal data.
const EMAIL = /[a-z0-9._%+-]+@(?!example\.com\b)[a-z0-9.-]+\.[a-z]{2,}/i;

// The real values from the git-ignored env files, when they exist locally.
const SECRET_ENV_NAMES = [
  "LENDLOOP_SHARED_SECRET",
  "N8N_SHARED_SECRET",
  "N8N_ENCRYPTION_KEY",
  "CLERK_SECRET_KEY",
];

function readEnvValues() {
  const values = [];
  for (const file of [".env", ".env.local"]) {
    if (!existsSync(file)) {
      continue;
    }
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const [name, ...rest] = line.split("=");
      const value = rest.join("=").trim().replace(/^"|"$/g, "");
      if (SECRET_ENV_NAMES.includes(name) && value.length >= 8) {
        values.push(value);
      }
    }
  }
  return values;
}

// Walks the JSON and reports every place a secret could be.
function findProblems(node, path, problems) {
  if (Array.isArray(node)) {
    node.forEach((item, index) =>
      findProblems(item, `${path}[${index}]`, problems),
    );
    return;
  }
  if (typeof node !== "object" || node === null) {
    return;
  }
  for (const [key, value] of Object.entries(node)) {
    const here = `${path}.${key}`;
    if (SECRET_KEYS.has(key) && value !== "") {
      problems.push(`${here} looks like a secret`);
    }
    if (PRIVATE_KEYS.has(key)) {
      problems.push(`${here} describes the n8n owner`);
    }
    if (typeof value === "string" && EMAIL.test(value)) {
      problems.push(`${here} contains an email address`);
    }
    // A credential reference must be only { id, name }.
    if (path.endsWith(".credentials") && typeof value === "object") {
      const extra = Object.keys(value ?? {}).filter(
        (field) => field !== "id" && field !== "name",
      );
      if (extra.length > 0) {
        problems.push(`${here} holds credential data: ${extra.join(", ")}`);
      }
    }
    findProblems(value, here, problems);
  }
}

const secrets = readEnvValues();
const problems = [];
const files = readdirSync(FOLDER).filter((file) => file.endsWith(".json"));
for (const file of files) {
  const text = readFileSync(`${FOLDER}/${file}`, "utf8");
  if (secrets.some((secret) => text.includes(secret))) {
    problems.push(`${file} contains a real secret value`);
  }
  findProblems(JSON.parse(text), file, problems);
}

if (problems.length > 0) {
  console.error(
    `Secrets or personal data found in ${FOLDER}/:\n- ${problems.join("\n- ")}`,
  );
  process.exit(1);
}
console.log(`No secrets or personal data in ${files.length} workflow files.`);
