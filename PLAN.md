# LendLoop build plan

The build order for LendLoop. The design itself (tables, roles, security
rules) is in `CLAUDE.md`. Each step ends with a check and one small commit.

Status: [x] done, [ ] to do

## Foundation
- [x] **Step 3: Next.js project.** App Router, TypeScript, Tailwind, ESLint.
- [x] **Step 4: CLAUDE.md.** Stack, data model, roles, rules.
- [x] **Step 5: This plan.**
- [ ] **Step 6: Convex and schema.** Connect Convex, define the four tables
  and their indexes.
  Check: the tables show up in the Convex dashboard.
- [ ] **Step 7: Clerk sign-in.** Sign-in and sign-out, and Convex can verify
  who is signed in.
  Check: a signed-out visitor cannot open the dashboard.
- [ ] **Step 8: Users and roles.** Save each user in Convex with the role
  "user", and write the shared "must be signed in" and "must be admin" checks.
  Check: a normal user calling an admin function gets an error.

## Core app
- [ ] **Step 9: Tools backend.** Create, edit, delete and list tools.
  Check: only the owner can edit or delete a tool.
- [ ] **Step 10: Public page and My listings.** Tagline, public tool list with
  a category filter, and forms for the user's own tools.
  Check: signed-out visitors receive only name and category from Convex.
- [ ] **Step 11: Loan requests.** Request a tool for a date range, and see
  it in My requests.
  Check: bad dates, own tools and overlapping approved loans are refused.
- [ ] **Step 12: Approve, decline, return.** The Incoming requests page.
  Check: only the owner can act, and only on a valid status
  (for example, a declined loan cannot be returned).
- [ ] **Step 13: Admin page.** Remove any listing, see all loans, mark a user
  as Trusted Lender.
  Check: the rules hold in Convex even if the page is bypassed.

## Automation
- [ ] **Step 14: Signed endpoints.** HMAC signing and checking in Convex, plus
  `processedEvents` so a repeated event counts once.
  Check: a bad signature is rejected, and a repeat changes nothing.
- [ ] **Step 15: n8n with Docker Compose.** Run n8n locally, with secrets kept
  out of git.
  Check: n8n and Convex can reach each other.
- [ ] **Step 16: Workflow 1.** Assumed: notify the owner about a new request.
- [ ] **Step 17: Workflow 2.** Assumed: on a schedule, remind borrowers before
  the due date, mark late loans as overdue, and write the result to Convex.
  Check for both: they run end to end, and the exported JSON has no secrets.

## Finish
- [ ] **Step 18: Full check.** Lint, production build, and a walk through
  every role: signed out, user, admin.
- [ ] **Step 19: README.** Setup, environment variables, design decisions,
  how to import the workflows, known limits.

## Open questions
1. **The two workflows.** Confirm steps 16 and 17 against the assignment text.
2. **Reaching n8n.** Cloud Convex cannot call n8n on a laptop's localhost.
   Decide in step 15: a tunnel, or n8n asks Convex for new events.
3. **First admin.** Suggested: set the role by hand in the Convex dashboard, so
   no public code path can create an admin.
