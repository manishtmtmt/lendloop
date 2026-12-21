# LendLoop

A neighbourhood tool-lending app. Neighbours list tools they own, borrow each
other's tools for a date range, and the owner approves, declines and marks
them returned. n8n workflows send the emails: the owner hears about a new
request, the borrower hears whether it was approved or declined, and
borrowers are reminded each day about overdue tools.

**Stack:** Next.js 16 (App Router) with TypeScript and Tailwind, Clerk for
sign-in, Convex for the backend and database, and n8n in Docker Compose for
automation.

## Contents

- [Features and roles](#features-and-roles)
- [Architecture](#architecture)
- [Setup](#setup)
- [Environment variables](#environment-variables)
- [n8n workflows](#n8n-workflows)
- [Security and data minimisation](#security-and-data-minimisation)
- [Tests and checks](#tests-and-checks)
- [Project structure](#project-structure)
- [What would change for production](#what-would-change-for-production)

## Features and roles

| Role           | Can do                                                                                                                                                                              |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Signed out** | See the tagline and the tool list (name and category only), filtered by category.                                                                                                   |
| **User**       | Create, edit, hide and delete their own tools. Request someone else's tool for a date range. Approve or decline requests on their own tools, and mark their lent tools as returned. |
| **Admin**      | Everything a user can do, plus remove any listing, see all loans, and mark a user as "Trusted Lender".                                                                              |

A loan moves through these statuses:

```mermaid
stateDiagram-v2
  [*] --> pending: borrower requests
  pending --> approved: owner approves
  pending --> declined: owner declines
  approved --> returned: owner marks returned
  approved --> overdue: daily reminder sent (n8n)
  overdue --> returned: owner marks returned
```

Business rules, all enforced in Convex:

- A loan lasts at most 30 days, cannot start in the past, and must end on or
  after its start date.
- You cannot borrow your own tool, a hidden tool, or a tool already booked for
  overlapping dates. Approving re-checks the overlap.
- A tool with an open loan cannot be deleted. An admin can remove a tool that
  has only pending requests; those requests are declined first.

## Architecture

```mermaid
flowchart LR
  Browser["Browser<br/>Next.js app"] -- "sign in" --> Clerk
  Browser -- "queries and mutations<br/>(Clerk token)" --> Convex
  Convex -- "verifies token" --> Clerk
  Convex -- "signed webhook:<br/>loan requested" --> Tunnel["Cloudflare tunnel"]
  Tunnel --> N8N["n8n<br/>(Docker Compose)"]
  N8N -- "signed HTTP:<br/>overdue loans, reminder sent" --> Convex
  N8N -- "SMTP" --> Email["Email"]
```

- **Next.js** (`src/`) only displays data. Pages do routing, components
  display, and hooks hold state and call Convex.
- **Convex** (`convex/`) holds every business rule and access check. Tables
  are `users`, `tools`, `loans` and `processedEvents` (see `convex/schema.ts`).
- **Clerk** signs users in. Convex checks the Clerk token on every call
  (`convex/auth.config.ts`) and reads the user from it, never from the
  arguments.
- **n8n** runs locally in Docker. Convex runs in the cloud and can't reach
  `localhost`, so a Cloudflare quick tunnel gives n8n a public https address.

### Workflow 1: new request notification

1. A borrower requests a tool. In the same transaction, `createLoan` schedules
   `notifications.notifyLoanRequested`.
2. That action builds a small payload (names, owner email, tool, dates and an
   `eventId`), signs it, and posts it to n8n's webhook
   `/webhook/lendloop/loan-requested`.
3. n8n recomputes the signature, rejects a bad or expired one with 401, and
   emails the owner.

### Workflow 2: daily overdue reminder

1. Every day at 9:00 (`GENERIC_TIMEZONE`), n8n sends a signed request to
   Convex `POST /n8n/overdue-loans`.
2. Convex returns approved loans whose end date has passed, at most 50 per run.
3. n8n emails each borrower, then sends a signed `POST /n8n/reminder-sent`
   with `{ eventId, loanId }`.
4. Convex records the event in `processedEvents` and moves the loan to
   `overdue` in one transaction. A repeated event changes nothing, and an
   overdue loan is not listed again, so running the workflow twice sends no
   second email.

### Workflow 3: approved or declined

Not one of the two required workflows; added so borrowers hear the answer.

1. The owner approves or declines. In the same transaction, the loan action
   schedules `notifications.sendLoanNotification` with `kind: "decided"`
   (`LOAN_ACTIONS` in `convex/lib/loanStatus.ts` says which actions notify).
2. Convex signs a payload with the decision, the borrower's name and email,
   the owner's name, the tool and the dates, and posts it to
   `/webhook/lendloop/loan-decided`.
3. n8n checks the signature the same way as workflow 1 and emails the
   borrower. Marking a loan returned sends no email.

Both notifications go through one function; each kind is one entry in
`NOTIFICATION_PATHS` and one payload builder in `convex/notifications.ts`.

### Error workflow

All three workflows name **LendLoop: error alert** as their error workflow. When a
run still fails after its retries, it emails `LENDLOOP_ALERT_EMAIL` with the
workflow, the failed step, the error and a link to the run.

## Setup

You need Node.js 20 or later, Docker Desktop, and free accounts on
[Clerk](https://clerk.com) and [Convex](https://convex.dev). Email is sent
through any SMTP account, for example Gmail with an
[app password](https://support.google.com/accounts/answer/185833).

### 1. Install

```bash
git clone https://github.com/manishtmtmt/lendloop.git
cd lendloop
npm install
```

### 2. Convex

```bash
npx convex dev
```

This logs you in, creates a dev deployment, writes `CONVEX_DEPLOYMENT`,
`NEXT_PUBLIC_CONVEX_URL` and `NEXT_PUBLIC_CONVEX_SITE_URL` to `.env.local`,
and pushes the functions. Leave it running while you develop. The first push
fails until the Convex variables in step 4 are set; that is expected.

### 3. Clerk

1. Create a Clerk application.
2. Copy its keys into `.env.local` as `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and
   `CLERK_SECRET_KEY`.
3. In the Clerk dashboard, open **Sessions → Customize session token** and set
   the claims to:

   ```json
   {
     "aud": "convex",
     "name": "{{user.full_name}}",
     "email": "{{user.primary_email_address}}"
   }
   ```

4. Copy the **Frontend API URL** (for example
   `https://your-app.clerk.accounts.dev`). It is the issuer domain below.

### 4. Convex environment variables

Generate a shared secret for signing, then set the variables:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://your-app.clerk.accounts.dev
npx convex env set N8N_SHARED_SECRET <the secret you generated>
npx convex env set N8N_BASE_URL http://localhost:5678
```

`N8N_BASE_URL` is replaced with the tunnel address in step 6.

### 5. Start the app and make an admin

```bash
npm run dev
```

Open http://localhost:3000 and sign up. Every new user has the role `user`.
No page or public function can create an admin; make the first one from a
terminal:

```bash
npx convex run users:makeAdmin '{"email": "you@example.com"}'
```

In PowerShell, write it as
`npx convex run users:makeAdmin --% "{\"email\": \"you@example.com\"}"`.

### 6. n8n with Docker Compose

1. Copy `.env.example` to `.env` and fill it in (see
   [Environment variables](#environment-variables)). Use the same shared
   secret as `N8N_SHARED_SECRET`.
2. Start n8n and the tunnel, then tell Convex the tunnel's address:

   ```bash
   docker compose up -d
   npm run n8n:connect
   ```

   The quick tunnel gets a new address on every start, so run
   `npm run n8n:connect` after each `docker compose up`.

3. Open http://localhost:5678 and create the n8n owner account.
4. Check that Convex can reach n8n:

   ```bash
   npx convex run n8nConnection:checkN8nConnection
   ```

   It should return `{ "reachable": true, "status": 200 }`.

### 7. Import the workflows

1. In n8n, go to **Credentials → Add credential** and create two credentials
   with exactly these names:
   - **LendLoop shared secret**, type **Crypto**: set **Hmac Secret** to the
     shared secret.
   - **Gmail SMTP**, type **SMTP**: host `smtp.gmail.com`, port `465`, SSL on,
     and your Gmail address and app password.
2. Import the four files in `n8n/` (**Workflows → Import from file**), in
   this order: `error-alert.json`, `loan-request-notification.json`,
   `loan-decision-notification.json`,
   `overdue-reminder.json`.
3. Open each workflow. In any node marked with a warning, pick the matching
   credential. Then **Publish** (activate) all four.

You can also import from the command line:

```bash
docker compose cp n8n/overdue-reminder.json n8n:/tmp/wf.json
docker compose exec n8n n8n import:workflow --input=/tmp/wf.json
```

### 8. Try it

- Request someone else's tool from the home page: the owner gets an email.
- Open **LendLoop: daily overdue reminder** in n8n and click **Run now** to
  send reminders for any overdue approved loans without waiting until 9:00.

## Environment variables

Real values live only in git-ignored files, Convex, or n8n credentials.

**`.env.local`** (Next.js, written mostly by `npx convex dev`)

| Name                                | What it is                                              |
| ----------------------------------- | ------------------------------------------------------- |
| `CONVEX_DEPLOYMENT`                 | The Convex dev deployment. Written by `npx convex dev`. |
| `NEXT_PUBLIC_CONVEX_URL`            | Convex client address (`.convex.cloud`).                |
| `NEXT_PUBLIC_CONVEX_SITE_URL`       | Convex HTTP address (`.convex.site`), used by n8n.      |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk publishable key.                                  |
| `CLERK_SECRET_KEY`                  | Clerk secret key. Secret.                               |

**Convex** (`npx convex env set`, declared in `convex/convex.config.ts`)

| Name                      | What it is                                                            |
| ------------------------- | --------------------------------------------------------------------- |
| `CLERK_JWT_ISSUER_DOMAIN` | Clerk Frontend API URL. Convex accepts tokens from this issuer only.  |
| `N8N_SHARED_SECRET`       | HMAC key for every request between Convex and n8n, both ways. Secret. |
| `N8N_BASE_URL`            | n8n's public address. Set by `npm run n8n:connect`.                   |

**`.env`** (Docker Compose, template in `.env.example`)

| Name                       | What it is                                                                                |
| -------------------------- | ----------------------------------------------------------------------------------------- |
| `N8N_ENCRYPTION_KEY`       | Encrypts the credentials n8n stores. Keep it, or saved credentials can't be read. Secret. |
| `LENDLOOP_SHARED_SECRET`   | The same value as `N8N_SHARED_SECRET`. Secret.                                            |
| `LENDLOOP_CONVEX_SITE_URL` | `NEXT_PUBLIC_CONVEX_SITE_URL`, which workflow 2 calls.                                    |
| `LENDLOOP_ALERT_EMAIL`     | Where the error workflow sends alerts.                                                    |
| `GENERIC_TIMEZONE`         | Time zone for the daily schedule. Defaults to `Asia/Kolkata`.                             |

## n8n workflows

| File                                  | Trigger                       | What it does                                                       |
| ------------------------------------- | ----------------------------- | ------------------------------------------------------------------ |
| `n8n/loan-request-notification.json`  | Webhook from Convex           | Verifies the signature, emails the tool's owner.                   |
| `n8n/loan-decision-notification.json` | Webhook from Convex           | Verifies the signature, emails the borrower the owner's answer.    |
| `n8n/overdue-reminder.json`           | Daily at 9:00, or **Run now** | Reads overdue loans, emails each borrower, writes the status back. |
| `n8n/error-alert.json`                | A LendLoop workflow fails     | Emails the admin the failed step and error.                        |

**Retries.** Inside n8n, every email step and every call to Convex tries 3
times, 5 seconds apart. If Convex can't deliver a notification to n8n, it
tries again after 30 seconds, 2 minutes, 10 minutes and 1 hour
(`convex/lib/retry.ts`), then logs an error. Retried write-backs are safe
because they are idempotent.

**Exporting changes.** After editing a workflow in the n8n editor, run:

```bash
npm run n8n:export
```

It exports all four workflows into `n8n/`, keeps only the fields needed to
import them (n8n's raw export also includes the owner's name, email and
project), and then runs `npm run check:n8n`. That check fails if a file holds
a secret-looking field, credential data beyond an id and a name, a real secret
from your env files, owner details, or any email address outside
`example.com`.

## Security and data minimisation

**Access control lives in Convex.** The UI hides buttons a user can't use, but
every rule is checked again in the Convex function (`convex/lib/auth.ts`):

- `requireUser` for anything a signed-in user does, `requireAdmin` for admin
  functions.
- Owner checks for editing, deleting and acting on loans.
- The caller is always taken from the Clerk token, never from arguments.
- Functions only n8n or a terminal should call (`makeAdmin`, the reminder
  write-back) are `internal` and can't be called from a browser.
- Every argument is validated with `v` validators, and expected errors are
  thrown as `ConvexError` with a clear message.

**Signed traffic between Convex and n8n.** Every request in both directions
is signed with HMAC-SHA256 (`convex/lib/hmac.ts`,
`convex/lib/signedRequests.ts`):

- The signature covers `timestamp.body`, and is sent as
  `x-lendloop-signature: sha256=<hex>` with `x-lendloop-timestamp`.
- A request older than 5 minutes is rejected, so a captured request can't be
  replayed later.
- Convex compares signatures in constant time (`crypto.subtle.verify`).
- n8n checks the signature before doing anything, and answers 401 otherwise.

**Idempotent write-backs.** Each event carries an `eventId`. Convex records it
in `processedEvents` in the same transaction as the change, so a retried or
repeated write-back is applied once.

**Secrets.** Secrets live only in `.env.local`, `.env`, Convex env and n8n
credentials, all outside git. Workflows reference credentials by name and read
addresses through `$env`, so the exported JSON contains no secret values, and
`npm run check:n8n` checks that.

**Data minimisation.**

- Signed-out visitors receive only each tool's name and category.
- The admin user list never includes email addresses.
- n8n receives only what an email needs: names, the recipient's email, the
  tool's name, dates and ids. It never receives full user records, Clerk ids
  or other users' emails.
- The n8n editor is bound to `127.0.0.1`. Only the webhook path is useful
  through the tunnel, and it requires a valid signature.

## Tests and checks

```bash
npm test             # Convex function tests (vitest + convex-test)
npm run lint         # ESLint
npm run format:check # Prettier
npm run check:n8n    # no secrets or personal data in n8n/
npm run build        # production build
```

The tests cover every access rule and business rule in Convex: sign-in and
admin checks, tool ownership, loan dates and overlaps, status changes, signed
endpoints (wrong and expired signatures), idempotent write-backs, the
overdue selection, and retries.

## Project structure

```
src/
  app/                 routes only: / (public), /dashboard, /admin
  features/            code for one feature: users, tools, loans, admin
    <feature>/components, <feature>/hooks
  components/          shared UI: ui/ (Button, Input...), layout/, providers/
  hooks/               shared hooks (useAsyncAction, usePagedList)
  lib/                 helpers with no UI (dates, errors)
  proxy.ts             protects /dashboard and /admin
convex/
  schema.ts            tables and indexes
  users.ts, tools.ts, loans.ts, reminders.ts, notifications.ts
  http.ts              signed HTTP endpoints for n8n
  lib/                 auth checks, HMAC, loan rules, retries
  *.test.ts            tests next to the code they test
n8n/                   exported workflows (no secrets)
scripts/               n8n connect, export and secret check
docker-compose.yml     n8n and the Cloudflare tunnel
```

## What would change for production

- **Hosting.** Deploy the app to Vercel (or similar) and Convex to a
  production deployment (`npx convex deploy`), with a production Clerk
  instance and its own keys.
- **n8n.** Run n8n on a server or n8n Cloud with a fixed domain and TLS,
  instead of a laptop and a quick tunnel whose address changes. Use Postgres
  instead of SQLite, queue mode with workers for load, and backups. Keep the
  editor behind SSO or a VPN, and expose only the webhook path.
- **Secrets.** Keep them in a secrets manager, rotate the shared secret on a
  schedule, and accept two secrets during a rotation so nothing breaks.
- **Email.** Use a transactional email provider (Postmark, SES, Resend) with a
  verified domain, SPF/DKIM, bounce handling and unsubscribe links, instead of
  a personal Gmail account.
- **Reliability.** Process overdue loans in pages until none are left (today
  one run handles 50, and the rest wait for the next day). Add a dead-letter
  record for notifications that give up, so an admin can resend them. Store
  dates with the user's time zone instead of UTC days.
- **Monitoring.** Send Convex logs and n8n errors to an alerting tool (for
  example Sentry or Datadog) instead of only email.
- **Abuse and privacy.** Rate-limit loan requests, add audit logs for admin
  actions, let users delete their data, and set a retention period for
  `processedEvents` and old loans.
- **Delivery.** Run lint, tests, the n8n secret check and the build in CI on
  every pull request, with preview deployments.
