# Orgbase

A multi-tenant SaaS starter: organizations, roles, invitations, plan limits, Stripe subscriptions and an audit log, on Next.js and Supabase. The database enforces every rule, so a raw API call from the browser is no more dangerous than a click in the UI. Tests prove it by signing in as real users from different organizations and trying to read each other's data.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white) ![Supabase](https://img.shields.io/badge/Supabase-Auth_%C2%B7_RLS_%C2%B7_Edge_Functions-3ECF8E?logo=supabase&logoColor=white) ![Stripe](https://img.shields.io/badge/Stripe-Billing-635BFF?logo=stripe&logoColor=white) ![Vitest](https://img.shields.io/badge/Vitest-20_tests-6E9F18?logo=vitest&logoColor=white) ![Deno](https://img.shields.io/badge/Deno-6_tests-70FFAF?logo=deno&logoColor=black)

## Features

- **Organizations.** Create several, switch between them, rename and delete. The database guarantees exactly one Owner per organization.
- **Team.** Invitations by email that can be accepted, declined, revoked, resent or left to expire after 7 days. Role changes, removal, leaving and ownership transfer.
- **Billing.** Free, Pro and Team plans, a 14-day trial per organization, Checkout and the Customer Portal, and a webhook that mirrors Stripe into the database.
- **Limits.** Seats and projects per plan, enforced by triggers and RPCs. A downgrade never deletes data, it only blocks growth.
- **Audit log.** Append-only and written by the database. Owner and Admin can read it, search it and filter it by area, person and period.
- **Product data.** Projects are the one table an organization owns. Replace them with your own domain.

### Roles

| Capability                                          | Owner | Admin | Member |
| --------------------------------------------------- | :---: | :---: | :----: |
| Work with projects                                  |  yes  |  yes  |  yes   |
| Rename the organization, manage members and invites |  yes  |  yes  |   -    |
| Read the audit log                                  |  yes  |  yes  |   -    |
| Manage billing                                      |  yes  |   -   |   -    |
| Transfer ownership, delete the organization         |  yes  |   -   |   -    |

An Admin cannot change or remove the Owner, and the Owner cannot leave without transferring ownership first.

## Screenshots

### Create organization

A name, a workspace address and optional teammates who join as members. The creator becomes the Owner.

![Create organization](docs/screenshots/create-organization.webp)

### Invite people

An Owner or Admin invites by email, picks a role and sees how many seats the invitations use.

![Invite people](docs/screenshots/invite-people.webp)

### Invitation

Accepted with the email the invitation was sent to.

![Invitation](docs/screenshots/invitation.webp)

### Checkout

Stripe's hosted page, opened from the plan cards, with the 14-day trial.

![Checkout](docs/screenshots/checkout.webp)

### Billing during the trial

Plan, trial end date, usage and plan cards.

![Billing during the trial](docs/screenshots/billing-trial.webp)

### Billing

An active subscription: renewal date, seats and projects used against the plan.

![Billing](docs/screenshots/billing.webp)

### Audit log

Who did what, visible to Owner and Admin only. Stripe appears as the author of billing entries.

![Audit log](docs/screenshots/audit-log.webp)

### Another organization's address

A user has no access to the data of an organization they do not belong to.

![Another organization's address](docs/screenshots/other-organization.webp)

### Settings

Organization details and ownership transfer for the Owner and Admin, and below them the profile of the signed-in person with the organizations they belong to.

![Organization settings](docs/screenshots/settings-organization.webp)

![Profile settings](docs/screenshots/settings.webp)

## Architecture

The app is Supabase-centric, the way apps started in Lovable or Bolt are built, but with the security those apps usually lack. The browser reads and writes organization data through supabase-js with the user's session. Between the user and another tenant's data there are only row-level security, column grants and RPCs, so those are where the rules live.

```mermaid
flowchart LR
  subgraph clients["Clients"]
    direction TB
    browser["Browser<br/>supabase-js"]
    next["Next.js server"]
  end

  subgraph supabase["Supabase"]
    direction TB
    api["Data API"]
    auth["Auth"]
    db[("Postgres<br/>RLS, triggers, RPCs")]
    userfns["Edge Functions"]
    hook["Stripe webhook"]
  end

  subgraph ext["External services"]
    direction TB
    stripe["Stripe"]
    mail["Resend or Mailpit"]
  end

  browser -->|"reads, writes, RPCs<br/>user JWT"| api
  browser -->|"invoke<br/>user JWT"| userfns
  next -->|"user JWT"| api
  next -->|"sign in, session"| auth
  api --> db
  userfns ==> db
  hook ==> db
  userfns -->|"Checkout, Portal"| stripe
  userfns -->|"invitation email"| mail
  stripe -->|"signed event"| hook

  classDef privileged stroke:#C2410C,stroke-width:2px
  class userfns,hook privileged
```

The thick arrows are the only paths that use the service role, and both start in an Edge Function: one after a role check in the database, the other after the Stripe signature.

| Where          | Runs on     | Does                                                                                                                           |
| -------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Browser        | supabase-js | Reads and writes organization data with the publishable key and the user's session                                             |
| Next.js        | Node.js     | UI, server rendering, sign-in through `@supabase/ssr` with the session in cookies. No service role and no Stripe key           |
| Postgres       | SQL         | Row-level security, triggers and RPCs: roles, invitations, plan limits, audit log. Business rules live here, not in TypeScript |
| Edge Functions | Deno        | Everything that needs a secret: Checkout, Customer Portal, the Stripe webhook, invitation emails, account deletion             |

### Edge Functions

- `create-checkout` opens a Stripe Checkout session for the Owner, with a 14-day trial if the organization has not used one.
- `create-portal` opens the Stripe Customer Portal for the Owner, to change or cancel the plan and update payment details.
- `send-invitation` emails an invitation link to the invited address. Owner and Admin only.
- `delete-organization` cancels the organization's Stripe subscriptions and deletes the organization. The Owner must type its name to confirm.
- `delete-account` deletes the caller's account. Organizations where they are the only member are deleted with it, and an Owner of an organization with other members must transfer ownership first.
- `stripe-webhook` receives Stripe events, checks their signature and mirrors the subscription into the database.

All of them check the caller's JWT and role before doing anything, except the webhook, which trusts only the Stripe signature.

Stripe code exists only in `supabase/functions`. Next.js calls the functions and never imports Stripe. Plans live in one file without imports, `supabase/functions/_shared/plans.ts`, read by both the functions and the app, and a test checks it against `private.plans`.

## Audit log

Entries are written by triggers and `private` functions, never by users, and billing entries by the webhook. Users have no `insert`, `update` or `delete` grant on the table, and only Owner and Admin of the same organization can read it.

## Quick start

Prerequisites: Node.js 24 (`.nvmrc`), Yarn 4 through Corepack, Docker for the local stack and Deno 2 for the Edge Functions.

```bash
nvm use
corepack enable
yarn install
```

The app runs against a hosted Supabase project. The local stack in Docker is for tests and for trying migrations.

### Run the app

1. Create a Supabase project and link it:

```bash
yarn supabase login
yarn supabase link --project-ref <ref>
```

2. Create `.env` from the template and fill in the three public values (Project Settings > API):

```bash
cp .env.example .env
```

| Variable                               | Description                                                     |
| -------------------------------------- | --------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`                  | Public URL of the app, `http://localhost:3000` in development   |
| `NEXT_PUBLIC_SUPABASE_URL`             | Supabase project URL                                            |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key. Never put the service role or Stripe keys here |

3. Apply the migrations, then start the app:

```bash
yarn db:push
yarn dev
```

`yarn build && yarn start` runs the production build instead.

### Hosted Supabase settings

`yarn db:push` applies migrations only. Authentication is configured in the dashboard and must match what the app expects:

1. **URLs.** Set Site URL to `NEXT_PUBLIC_APP_URL`.
2. **Email templates.** Paste `supabase/templates/confirmation.html` into Confirm signup and `recovery.html` into Reset password. They link to `/auth/confirm`, which verifies the token only when the person presses the button, so email link scanners cannot spend it.
3. **Confirm email.** Turn it on.

### Edge Functions and Stripe

Secrets for the functions live in `supabase/functions/.env`, never in the root `.env`:

```bash
cp supabase/functions/.env.example supabase/functions/.env
```

| Variable                | Description                                                          |
| ----------------------- | -------------------------------------------------------------------- |
| `APP_URL`               | Public URL of the app, used in invitation links and Stripe redirects |
| `STRIPE_SECRET_KEY`     | Stripe test-mode secret key                                          |
| `STRIPE_WEBHOOK_SECRET` | Signing secret of the webhook endpoint                               |
| `MAIL_FROM`             | Sender of invitation emails                                          |
| `RESEND_API_KEY`        | Resend key for invitation emails                                     |
| `MAILPIT_URL`           | Tests only: send invitation emails to Mailpit instead of Resend      |

1. Create the products, the four prices and the Customer Portal configuration. The script can be run again safely:

```bash
yarn stripe:seed
```

2. Send the secrets to the project and deploy the functions:

```bash
yarn supabase secrets set --env-file supabase/functions/.env
yarn functions:deploy
```

3. In the Stripe Dashboard add a webhook endpoint at `https://<ref>.supabase.co/functions/v1/stripe-webhook` for `customer.subscription.created`, `customer.subscription.updated` and `customer.subscription.deleted`, and copy its signing secret into `STRIPE_WEBHOOK_SECRET`.

Migrations and functions reach the hosted project only by hand, with `yarn db:push` and `yarn functions:deploy`. There is no deploy workflow.

## Scripts

| Command                    | Description                                                       |
| -------------------------- | ----------------------------------------------------------------- |
| `yarn dev`                 | Development server                                                |
| `yarn build`, `yarn start` | Production build and server                                       |
| `yarn lint`                | ESLint, warnings fail                                             |
| `yarn typecheck`           | TypeScript                                                        |
| `yarn format:check`        | Prettier                                                          |
| `yarn test`                | Vitest against the local stack                                    |
| `yarn e2e`                 | Playwright flows against the production build and the local stack |
| `yarn functions:check`     | `deno fmt --check`, `deno lint`, `deno check`                     |
| `yarn functions:test`      | Deno tests of the Edge Functions against the local stack          |
| `yarn db:start`, `db:stop` | Start and stop the local stack                                    |
| `yarn db:reset`            | Recreate the local database from the migrations                   |
| `yarn db:types`            | Regenerate `src/lib/supabase/database.types.ts`                   |
| `yarn db:push`             | Apply migrations to the linked hosted project                     |
| `yarn functions:deploy`    | Deploy the Edge Functions to the linked hosted project            |
| `yarn stripe:seed`         | Create Stripe products, prices and the portal configuration       |

After a migration run `yarn db:reset && yarn db:types`. A migration that has been applied to the hosted project is never edited: add a new one.

## Tests

The tests are few on purpose: the main flows, each with one positive and one negative case. Vitest signs in real users against the local stack and calls the Data API directly with the publishable key, so a policy mistake shows up as a leak and not as a mocked result. The Deno tests call the Edge Functions' handlers with an in-memory billing gateway, so no Stripe account is needed. Playwright drives the production build in a browser for the one flow that only a browser proves.

```bash
yarn db:start
yarn db:env:test > .env.test
yarn test
yarn functions:test
yarn e2e
```

### End-to-end

`yarn e2e` builds the app against the local stack, starts it on port 3200 and serves the Edge Functions with `supabase/functions/e2e.env`, which holds no secrets: it points invitation emails at the stack's Mailpit and sets placeholder Stripe values. Install the browser once with `yarn playwright install chromium`.

1. **Main flow.** Sign up, open the confirmation link from Mailpit, create an organization with a teammate to invite, check that the invitation email arrives and the invitation is pending, start a Pro trial, see the trial on Billing and the invitation and the trial in the audit log.
2. **Negative case.** A Member signs in, opens the audit log and gets the page that says only owners and admins can see it.

The trial is started the way the webhook does it, by writing the subscription through the service role, so the flow needs no Stripe account. The Stripe side, a signed and replayed webhook and Checkout for an Owner, is covered by the Deno tests.

### What the tests show

| Claim                                                                                   | Test                                                                                                                         |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| A user cannot read or change another organization's data                                | `tenancy.test.ts`: each user reads and renames only their own organization, gets no rows for another one and updates nothing |
| Only members can list an organization's members                                         | `tenancy.test.ts`: the member directory is empty for an outsider                                                             |
| Every table in the Data API has row-level security                                      | `rls-guard.test.ts`: finds none without it, and catches one that lacks it                                                    |
| A webhook delivered twice does not duplicate the subscription                           | `billing_test.ts`: duplicate and out-of-order events converge, a forged signature gets 400                                   |
| An Admin cannot change or remove the Owner, and the Owner cannot leave                  | `roles.test.ts`                                                                                                              |
| Ownership moves to another member and there is still one Owner                          | `roles.test.ts`                                                                                                              |
| An invitation is accepted only by the email it was sent to                              | `invitations.test.ts`                                                                                                        |
| Seats and projects stop at the plan limit through the raw API                           | `billing.test.ts`                                                                                                            |
| The plans config matches `private.plans`                                                | `billing.test.ts`                                                                                                            |
| A Member cannot read the audit log and nobody can change it                             | `audit-log.test.ts`                                                                                                          |
| A Member cannot start Checkout, an Owner gets a trial URL                               | `billing_test.ts`                                                                                                            |
| A Member cannot send an invitation, an Admin can                                        | `invitations_test.ts`                                                                                                        |
| An Admin cannot delete the organization, an Owner can and its subscription is cancelled | `account_test.ts`                                                                                                            |
| A signed-out visitor is sent to sign-in and back                                        | `access.test.ts`                                                                                                             |
| A right password starts a session, a wrong one does not                                 | `auth.test.ts`                                                                                                               |
| Sign up, invitation email, trial and audit log work end to end in a browser             | `main-flow.spec.ts`: the owner's flow                                                                                        |
| A Member who opens the audit log by its address is refused                              | `main-flow.spec.ts`: the member's flow                                                                                       |

### CI (Continuous integration)

GitHub Actions runs on pushes and pull requests to `main` and `dev`:

- **Lint, typecheck and build**: Prettier, ESLint, TypeScript and a production build.
- **Edge Functions**: `deno fmt --check`, `deno lint` and `deno check`.
- **Database**: starts the local stack, lints the schema, checks that the committed types are current, then runs `yarn test` and `yarn functions:test`.
- **End-to-end**: starts the local stack, installs Chromium and runs `yarn e2e`.
- **Dependency audit**: fails on high or critical vulnerabilities.

## Project layout

```
src/
  app/            Routes: (auth), app, org/[slug] (projects, members, billing, audit, settings), invite/[id]
  components/     Shared UI
  lib/            Supabase clients, schemas, plan and billing helpers
  server/         Server-only auth and organization code
supabase/
  migrations/     One topic per migration: baseline, organizations, roles, invitations, audit log, plans, billing
  functions/      Edge Functions and _shared (plans, billing gateway, mail)
  templates/      Auth email templates
test/             Vitest suites
e2e/              Playwright flows
scripts/          stripe-seed.ts
```

## Domain

Projects are the demo domain: a table with row-level security, a limit per plan and a page. To replace them, add a migration with your table and policies in the same pattern, a route under `src/app/org/[slug]/`, an entry in the sidebar and, if the table should be limited by plan, a column in `private.plans` and in `plans.ts`.
