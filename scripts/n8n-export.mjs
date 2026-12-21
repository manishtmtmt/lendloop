// Exports LendLoop's workflows from the running n8n into n8n/, then checks
// them for secrets. Run after changing a workflow in the editor:
//   npm run n8n:export
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const WORKFLOWS = {
  lendloopLoanReq1: "loan-request-notification",
  lendloopDecided1: "loan-decision-notification",
  lendloopOverdue1: "overdue-reminder",
  lendloopErrorWf1: "error-alert",
};

// Only what is needed to import the workflow again. n8n's export also lists
// who owns it (name, email, project), which must not be published.
const KEPT_FIELDS = [
  "id",
  "name",
  "nodes",
  "connections",
  "settings",
  "pinData",
];

function keepPortableFields(file) {
  const exported = JSON.parse(readFileSync(file, "utf8"));
  const workflow = Array.isArray(exported) ? exported[0] : exported;
  const portable = { active: false };
  for (const field of KEPT_FIELDS) {
    portable[field] = workflow[field];
  }
  writeFileSync(file, `${JSON.stringify(portable, null, 2)}\n`);
}

// The ids and file names above are fixed text, so nothing untrusted reaches
// the shell.
function run(command) {
  execSync(command, { stdio: ["ignore", "ignore", "inherit"] });
}

for (const [id, file] of Object.entries(WORKFLOWS)) {
  const inContainer = `/tmp/${file}.json`;
  run(
    `docker compose exec -T n8n n8n export:workflow --id=${id} --pretty --output=${inContainer}`,
  );
  run(`docker compose cp n8n:${inContainer} n8n/${file}.json`);
  run(`docker compose exec -T n8n rm -f ${inContainer}`);
  keepPortableFields(`n8n/${file}.json`);
  console.log(`Exported n8n/${file}.json`);
}

run("node scripts/check-n8n-exports.mjs");
