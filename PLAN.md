# LendLoop build plan

The build order for LendLoop. The design itself (tables, roles, security
rules) is in `CLAUDE.md`. Each step ends with a check and one small commit.

Status: [x] done, [ ] to do

## Foundation

- [x] **Step 3: Next.js project.** App Router, TypeScript, Tailwind, ESLint.
- [x] **Step 4: CLAUDE.md.** Stack, data model, roles, rules.
- [x] **Step 5: This plan.**
- [x] **Step 6: Convex and schema.** Connect Convex, define the four tables
      and their indexes.
      Check: the tables show up in the Convex dashboard.
- [x] **Step 7: Clerk sign-in.** Sign-in and sign-out, and Convex can verify
      who is signed in.
      Check: a signed-out visitor cannot open the dashboard.
- [x] **Step 8: Users and roles.** Save each user in Convex with the role
      "user", and write the shared "must be signed in" and "must be admin" checks.
      Check: a normal user calling an admin function gets an error.

## Core app

- [x] **Step 9: Tools backend.** Create, edit, delete and list tools.
      Check: only the owner can edit or delete a tool.
- [x] **Step 10: Public page and My listings.** Tagline, public tool list with
      a category filter, and forms for the user's own tools.
      Check: signed-out visitors receive only name and category from Convex.
- [x] **Step 11: Loan requests.** Request a tool for a date range, and see
      it in My requests.
      Check: bad dates, own tools and overlapping approved loans are refused.
      A tool with an open loan cannot be deleted.
- [x] **Step 12: Approve, decline, return.** The Incoming requests page.
      Check: only the owner can act, and only on a valid status
      (for example, a declined loan cannot be returned).
- [x] **Step 13: Admin page.** Remove any listing, see all loans, mark a user
      as Trusted Lender.
      Check: the rules hold in Convex even if the page is bypassed.

## Automation

- [x] **Step 14: Signed endpoints.** HMAC signing and checking in Convex, plus
      `processedEvents` so a repeated event counts once.
      Check: a bad signature is rejected, and a repeat changes nothing.
- [x] **Step 15: n8n with Docker Compose.** Run n8n locally, with secrets kept
      out of git.
      Check: Convex can call n8n, and n8n can call Convex.
- [x] **Step 16: Workflow 1, request notification.** A new loan request makes
      Convex call an n8n webhook with a signed payload, and n8n notifies the owner.
      Check: a real request sends one notification, and a bad signature is refused.
- [x] **Step 17: Workflow 2, daily overdue reminder.** Once a day n8n reads
      overdue loans from a Convex HTTP endpoint, reminds the borrowers, and writes
      the status back.
      Check: running it twice does not repeat the write-back or the reminder.
- [x] **Step 18: Retries and error workflow.** Failed calls are retried, and
      a separate n8n error workflow reports runs that still fail. Export all
      workflows to `n8n/`.
      Check: a forced failure reaches the error workflow, and the exported JSON
      has no secrets.

## Finish

- [x] **Step 19: Full check.** Lint, production build, and a walk through
      every role: signed out, user, admin.
- [x] **Step 20: README.** Docker Compose setup, environment variables,
      architecture, security and data minimisation, how to import the workflows,
      and a note on what would change for production.

## Extras

- [x] **Step 21: Borrower hears the answer.** Approving or declining a
      request emails the borrower through a third n8n workflow, signed like
      the others.
      Check: approve and decline send one email each, and returning sends none.

## Deliverables

- GitHub repo
- n8n workflow JSON exports (no secrets)
- README, including the production-changes note

## Open questions

1. **Reaching n8n.** Decided in step 15: a Cloudflare quick tunnel in Docker
   Compose gives n8n a public https address, and `npm run n8n:connect` saves
   it in Convex as `N8N_BASE_URL`. Webhooks still require the HMAC signature.
2. **First admin.** Decided in step 13: run the internal `users:makeAdmin`
   function from a terminal. No public code path can create an admin.
