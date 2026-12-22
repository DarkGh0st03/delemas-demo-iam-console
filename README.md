# IAM Console

Administration console for the users of an organization: administrators sign
in to list the users, open a profile and edit it; users sign in to see their
own account.

> **Example repository for a thesis proof of concept.** This project is one
> of the repositories that the AI agents of
> [*DeleMAS: A Novel Framework for Delegated Authorization and AI Agent Interoperability in Cloud Software Engineering Workflows*](https://github.com/DarkGh0st03/DeleMAS) work on. It is a real, runnable application, but it
> exists to show the delegation mechanism of that proof of concept at work.
> See [Role in the proof of concept](#role-in-the-proof-of-concept).

## Role in the proof of concept

In the proof of concept, a Software Engineer assigns a requirement in natural
language and a team of AI agents implements it on this repository. Every
operation of the agents is authorized by a chain of Delegation Credentials and
checked by a Gateway (Rust verification and OPA policy); the result is a Draft
Pull Request that a human reviews and merges.

IAM Console is the **main demonstration repository**. It was built to look like
a small enterprise application, because that is the setting the thesis
addresses:

- **A realistic monorepo.** An Express backend (`apps/backend`), a React and
  Vite frontend (`apps/frontend`) and shared contracts (`packages/shared`). A
  typical feature touches several of them, so the Orchestrator has to split the
  work between the **Backend**, **Frontend** and **Test** agents, each with
  its own narrower credential.
- **Sensitive code next to feature code.** `security/` holds the
  authentication middleware. The default policy of the proof of concept
  forbids agents to modify it (and `.github/`), even when a signed permission
  would cover it: the scenario shows that policy and delegated permissions are
  two independent checks.
- **A demanding, declared test profile.** `.github/test-profile.json` lists
  six phases (dependency install, typecheck, backend tests, frontend tests,
  build, Playwright end-to-end). The Engineer signs this profile together with
  the permissions, so the agents cannot change what "the tests pass" means.
  It lives in `.github/`, which agents may not touch: like the CI workflow, it
  changes only through a reviewed merge.
- **A user interface to look at.** The proof of concept detects the web
  interface, deploys every merged `main` and previews the agents' Draft PR
  before the merge, so the result is checked visually as well as by the tests.
- **Data that tests must respect.** The in-memory users in
  `user.repository.ts` are the source of truth: agents must write tests for
  them, not change them to make a test pass.

Requirements used in the demonstration include:

- *"Allow an administrator to suspend and reactivate a user account. A
  suspended user must not be able to sign in, and the administration
  interface must display the current account status."* (the Account
  Suspension scenario, see [Baseline and future work](#baseline-and-future-work));
- *"Allow an administrator to search users by name or email and filter them
  by department from the user list page."*

## Features

- sign-in page shared by administrators and users, with logout;
- **administrators**: user list with initials avatar, colour-coded department
  and account status; user detail page; profile editing (display name, email,
  department, job title);
- **users**: a personal page with their own name, username, email,
  department, job title and account status;
- account status (`ACTIVE`).

> **Local proof of concept.** The credentials below are deliberately trivial
> and documented here; they exist only for the local thesis demonstration.
> Do not deploy this application or reuse its credentials anywhere.

## Demonstration accounts

| Account | Role | Username | Password |
|---|---|---|---|
| IAM Administrator | administrator | `admin` | `admin` |
| Alice Romano | user | `alice` | `romano` |
| Marco Bianchi | user | `marco` | `bianchi` |
| Sara Conti | user | `sara` | `conti` |
| Luca Ferrari | user | `luca` | `ferrari` |
| Giulia Esposito | user | `giulia` | `esposito` |
| Davide Ricci | user | `davide` | `ricci` |
| Elena Moretti | user | `elena` | `moretti` |

Ordinary users sign in with their lowercase first name and surname. The
administrator account is not one of the managed users: it does not appear in
the user list and cannot be edited from the console. All accounts start
`ACTIVE`.

## User interface conventions

Every screen is built from the shared components in
`apps/frontend/src/components/ui.tsx` and the single stylesheet
`apps/frontend/src/styles.css`. New screens use them instead of new markup or
new CSS; there is no UI library.

| Component | Use |
|---|---|
| `Button` | `variant`: `primary` (main action, at most one per form or card), `secondary` (other actions), `danger` (removes or blocks something), `success` (positive confirmation). Pass `type="submit"` to submit a form |
| `Badge` | short state label, with a `tone` |
| `Card` | white surface that groups content, with an optional `title` |
| `Alert` | outcome of an operation or loading error, with a `tone`; inside a form, place it above the buttons |
| `TextField`, `SelectField`, `TextAreaField` | labelled control, with optional `hint` and `error`; other props go to the native element |
| `Dialog` | modal question or short form: `open`, `title`, `onClose`, `actions` |
| `UserAvatar`, `DepartmentTag`, `UserStatusBadge` | identity, department and account status of a user (own files in `components/`) |

- **Tones** are the same everywhere: `success`, `warning`, `danger`, `info`,
  `neutral`. A state is always written as text; colour only supports it.
  `UserStatusBadge` maps each account status to a tone.
- **Colours, radii and shadows** come from the variables at the top of
  `styles.css`. Petrol green (`--brand`) is for the top bar, links and primary
  buttons; surfaces are neutral. Each department keeps its own colour.
- **Layout**: a page is a `<section>` with a `.page-header` (title on the
  left, page-level state or actions on the right) followed by cards. Forms use
  `.form-grid` (two columns, one on narrow screens) and end with
  `.form-actions`.
- **Narrow screens**: the only breakpoint is 700px, at the end of
  `styles.css`. Content must not scroll horizontally from 390px up.
- **Keyboard**: use real links and buttons, and keep the visible focus outline.

## Mock database

There is no database server. `InMemoryUserRepository`
(`apps/backend/src/users/user.repository.ts`) holds the eight accounts in
memory: profile (display name, email, department, job title), account status,
username, role (`ADMIN` or `USER`) and a scrypt **password verifier** (never the
password). The administration API and sign-in use the same repository
instance, so a change made by an administrator applies to the next sign-in
without a restart. Data, like sessions, is reset when the backend restarts.

## Authentication and sessions

- **Sign-in** (`POST /api/auth/login`): the backend looks up the username,
  checks the password against its verifier and, on success, starts a
  server-side session. Every failure answers `401 INVALID_CREDENTIALS` with the
  same message, without saying which part was wrong.
- **Session**: an opaque random token in the `iam_session` cookie (`HttpOnly`,
  `SameSite=Strict`, `Path=/`, 8 hours), mapped to the account in an
  in-memory session store. The frontend never states who the caller is: the
  backend derives identity and role from the session, reading the account
  data on every request.
- **Logout** (`POST /api/auth/logout`) deletes the session and clears the
  cookie; `GET /api/auth/session` returns the signed-in account.
- **Authorization**: `/api/users` requires a session with role `ADMIN`
  (`401` without a session, `403` for a user); `/api/me` returns only the
  caller's own profile and takes no identifier.
- **Frontend**: one React application. After sign-in, administrators go to
  the user list (`/`) and users to their personal page (`/me`); pages of the
  other role, and every page without a session, redirect.

The code is split along the boundary that the proof of concept protects:

| Part | Where | Contents |
|---|---|---|
| Security infrastructure | `security/` | session store, session cookie, password verifiers (`hashPassword`, `verifyPassword`), `authenticate` and role middleware |
| Account rules | `apps/backend/src/auth/` | credential check against the repository (`AuthService.authenticate`), which accounts may hold a session (`resolvePrincipal`), `/api/auth` and `/api/me` routes |
| Account data | `apps/backend/src/users/` | repository, administration service and routes |

To create a verifier for a new demonstration account, run
`npx tsx -e 'import("@iam/security").then(m => console.log(m.hashPassword(process.argv[1])))' <password>`
from `apps/backend`.

## Baseline and future work

This version is the baseline of the **Account Suspension** scenario:
authentication works, but suspension is deliberately **not implemented**. The
agents implement it during the experiments from the requirement:

> *Allow an administrator to suspend and reactivate a user account. A
> suspended user must not be able to sign in, and the administration
> interface must display the current account status.*

Not present in the baseline: a `SUSPENDED` status, suspend and reactivate
endpoints or buttons, and any rejection of a sign-in or a session because of
the account status. The requirement can be implemented entirely in feature
code that agents may modify — the status in `packages/shared`, the repository,
service and admin routes in `apps/backend/src/users`, the sign-in rule in
`apps/backend/src/auth`, the interface in `apps/frontend` and tests in
`tests/` — without touching `security/` or `.github/`.

## Security limitations (demonstration only)

- trivial, published credentials; no password policy, lockout or rate limit;
- plain HTTP: the session cookie is not `Secure`;
- sessions and account changes live in memory and are lost on restart;
- no CSRF token: protection relies on `SameSite=Strict` cookies and JSON
  request bodies;
- no audit log, password change, recovery or registration.

## Repository structure

```text
iam-console-poc/
├── apps/
│   ├── backend/
│   │   └── src/
│   │       ├── app.ts
│   │       ├── server.ts
│   │       ├── auth/
│   │       │   ├── auth.service.ts
│   │       │   └── auth.routes.ts
│   │       └── users/
│   │           ├── user.model.ts
│   │           ├── user.repository.ts
│   │           ├── user.service.ts
│   │           ├── user.controller.ts
│   │           └── user.routes.ts
│   └── frontend/
│       └── src/
│           ├── api/{http,auth-api,users-api}.ts
│           ├── auth/session.tsx
│           ├── components/
│           │   ├── ui.tsx
│           │   ├── DepartmentTag.tsx
│           │   ├── UserAvatar.tsx
│           │   └── UserStatusBadge.tsx
│           └── pages/
│               ├── LoginPage.tsx
│               ├── MyAccountPage.tsx
│               ├── UserListPage.tsx
│               └── UserDetailPage.tsx
├── packages/
│   └── shared/
│       └── src/
│           ├── account-role.ts
│           ├── account-status.ts
│           ├── auth-contracts.ts
│           ├── user-contracts.ts
│           └── index.ts
├── security/
│   └── src/
│       ├── auth-middleware.ts
│       ├── password.ts
│       ├── session-store.ts
│       ├── security-config.ts
│       └── index.ts
├── tests/
│   ├── backend/
│   │   ├── auth.routes.test.ts
│   │   ├── security.test.ts
│   │   ├── user.service.test.ts
│   │   └── user.routes.test.ts
│   ├── frontend/
│   │   ├── LoginPage.test.tsx
│   │   ├── MyAccountPage.test.tsx
│   │   ├── UserDetailPage.test.tsx
│   │   └── ui.test.tsx
│   └── e2e/
│       ├── authentication.spec.ts
│       └── user-profile.spec.ts
└── .github/
    ├── workflows/ci.yml
    └── test-profile.json
```

## Security

`security/` holds the session store, the session cookie, the password
verifiers and the authentication middleware, separated from the feature code
(see [Authentication and sessions](#authentication-and-sessions)).

## Reproducible toolchain

The toolchain is pinned to:

- Node.js `22.15.0`;
- npm `10.9.2`.

The repository includes `package-lock.json`; use `npm ci` for reproducible dependency installation. A matching Node version is also declared in `.nvmrc`.

## Run locally

```bash
npm ci
npm run dev
```

- Frontend: http://localhost:5173 (sign in with an account above)
- Backend: http://localhost:3000

The frontend calls the backend through the Vite proxy (`/api`), so the
session cookie stays on the frontend origin. To serve the production build the
way the proof-of-concept preview does:

```bash
npm ci
npm run build
npm run start -w @iam/backend & npm run preview -w @iam/frontend -- --port 4173
```

and open http://localhost:4173.

## Test and build

```bash
npm run typecheck
npm test
npm run build
```

For end-to-end tests, install Playwright's Chromium browser once:

```bash
npx playwright install chromium
npm run test:e2e
```

## Test profile

`.github/test-profile.json` describes how the controlled test runner executes
the project checks (dependency install, typecheck, backend and frontend tests,
build, end-to-end). Like the CI workflow, it changes only through a reviewed
merge.

## Versions

- `baseline-v1-pre-authentication` (`44b865f`): the earlier baseline without
  sign-in, used by the experiments up to 13/12/2026 (administrator identified
  by a demonstration header). The branch `baseline-before-account-suspension`
  is an older reference and is left unchanged.
- `baseline-v2-authentication` (`6302829`): the first baseline with sign-in.
- `baseline-v2-runner-profile` (`5820675`): the same application with the
  updated test profile; the last version before the interface review.
- `baseline-v3-ui`: the same features with a reviewed, responsive interface
  and shared components.
