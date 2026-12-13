# IncidentOps

**MERN incident & bug tracking workspace** — report incidents, assign ownership, track resolution, and review operational metrics from MongoDB.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

| | |
| --- | --- |
| **Developer** | Raghuvaran Patlolla |
| **Assessment** | Frigga Cloud — Software Developer Intern technical assessment |
| **Repository** | <https://github.com/raghuvaranpatlolla/IncidentOps> |
| **Version** | 1.0 |

> The initial application was developed using **Codex**. **Code0** was subsequently used for a full-stack code quality review, Vite production-build debugging, an RBAC security review with automated JWT rejection testing, and a MongoDB performance review. See [AI-assisted development](#19-ai-assisted-development-using-code0) and [`docs/CODE0_USAGE.md`](docs/CODE0_USAGE.md).

## Table of Contents

1. [Overview](#1-project-overview)
2. [Problem statement & objectives](#2-problem-statement-and-objectives)
3. [Features](#3-implemented-features)
4. [Roles & permissions](#4-roles-and-permissions)
5. [Tech stack](#5-technology-stack)
6. [Architecture](#6-application-architecture)
7. [Project structure](#7-project-folder-structure)
8. [Database design](#8-mongodb-database-design)
9. [Prerequisites](#9-installation-prerequisites)
10. [Environment variables](#10-environment-variable-configuration)
11. [MongoDB replica set](#11-mongodb-replica-set-configuration)
12. [Administrator account](#12-administrator-account-creation)
13. [Running the app](#13-startup-commands)
14. [REST API](#14-rest-api-documentation)
15. [Screenshots](#15-screenshots)
16. [Testing](#16-automated-testing-and-verified-results)
17. [Production build](#17-production-build-results)
18. [Security](#18-security-implementation-and-audit-results)
19. [Code0 experience](#19-ai-assisted-development-using-code0)
20. [Code0 activities](#20-four-code0-development-activities)
21. [Limitations & roadmap](#21-known-limitations-and-future-enhancements)
22. [Developer & license](#22-developer-information-and-license)

---

## 1. Project overview

IncidentOps is a full-stack **MERN** (MongoDB, Express, React, Node.js) application for operational incident tracking. Team members report incidents with priority, severity, category, and environment; administrators assign work to developers; assignees move incidents through a governed lifecycle; and every change, comment, and assignment is written to an audit trail. A dashboard and analytics views summarise volume, distribution, resolution time, and developer workload directly from stored data — no fixtures or hardcoded statistics.

**Highlights**

- Transactional writes: an incident change and its activity-history entry commit atomically.
- Server-enforced RBAC and ownership rules (see [§4](#4-roles-and-permissions)).
- Session revocation: logout, deactivation, or role/status change invalidates previously issued JWTs.
- Search, filtering, sorting, and pagination over the incident list; charts on dashboard and analytics.
- Disposable demo mode and an isolated-memory test replica set for safe evaluation.

## 2. Problem statement and objectives

**Problem.** Incident reports in growing teams typically arrive scattered across chat, email, and ad-hoc tickets. Without a single record of ownership, severity, and history, follow-up is unreliable: nobody knows who owns an issue, what state it is in, whether it was resolved before, or how long resolution is taking.

**Objectives**

1. Provide one structured record per incident (reference, category, priority, severity, environment, affected service, reproduction steps).
2. Enforce a clear lifecycle — `Open → In Progress → Resolved → Closed`, with reopening from Resolved — so status is never ambiguous.
3. Make ownership explicit through reporter and assignee fields, with assignment restricted to administrators.
4. Keep a complete, queryable audit trail of creates, edits, assignments, status changes, and comments.
5. Give operators trustworthy, DB-backed metrics (counts, distributions, 30-day trend, average resolution time, workload) instead of hand-maintained reports.

**Out of scope** (by design for this assessment): real-time socket updates, file attachments, email/SMS notifications, CSV export, and SLA tracking. See [§21](#21-known-limitations-and-future-enhancements).

## 3. Implemented features

| Area | Functionality |
| --- | --- |
| Authentication | Register (always creates a **Developer**), login, persistent session restore, logout with server-side token revocation |
| Incidents | Create (`INC-####` references from an atomic counter), view, edit, search, filter (priority/status/category/assignee), sort (newest/oldest/priority), paginate |
| Lifecycle | Status transitions with resolution notes and `resolvedAt` timestamps; reopening clears resolution fields |
| Assignment | Admin-only assign/unassign to an active Developer (`null` unassigns) |
| Collaboration | Per-incident comments thread |
| Audit trail | Activity history for create/update/assign/status/resolve/reopen events |
| Dashboard | Total/open/in-progress/resolved-closed/critical counts, average resolution time, category & status charts, recent incidents, priority distribution |
| Analytics | 30-day creation trend (UTC), category/priority/status distributions, per-developer active workload |
| User management | Admin-only role promotion/demotion and activation/deactivation; self-change blocked; developers with open assignments must be reassigned first |
| UX | Protected shell with collapsible sidebar, mobile navigation, loading/error/empty states, confirmation dialogs, accessible landmarks and focus handling |
| Ops | `GET /api/health` database readiness probe; disposable seeded demo (`server/scripts/demo.js`) |

## 4. Roles and permissions

Public registration **never** creates an Administrator — the register handler ignores any supplied role and the model defaults to `Developer`. The first Admin is provisioned out-of-band (§12).

| Capability | Developer | Admin |
| --- | :---: | :---: |
| View dashboard, analytics, incidents, comments, history | ✅ | ✅ |
| Report an incident; add comments | ✅ | ✅ |
| Edit incident **details** | Own reports only | Any incident |
| Change **status** | Incidents assigned to them | Any incident |
| **Assign / unassign** developers | ❌ | ✅ |
| **Delete** incidents (with comments & history) | ❌ | ✅ |
| List all users; change roles; activate/deactivate | ❌ | ✅ |
| Change own role/status | ❌ | ❌ (409 — self-lockout guard) |

All rules are enforced **server-side**: route middleware gates admin-only endpoints, and the incident service re-checks ownership inside the transaction. Deactivated users are rejected on every protected request, and `tokenVersion` comparison revokes tokens issued before a logout or account change.

## 5. Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, React Router 7, Vite 8.4.2, Tailwind CSS 4 (`@tailwindcss/vite`), Recharts 3, Lucide icons, Axios |
| Backend | Node.js (ES modules), Express 5, Mongoose 9, JSON Web Tokens (`jsonwebtoken`, HS256, 8 h expiry), bcryptjs (cost 12), Helmet, CORS, express-rate-limit, express-validator, dotenv |
| Database | MongoDB **replica set or Atlas** (transactions required; standalone `mongod` is rejected at startup) |
| Testing | Jest 30, Supertest, `mongodb-memory-server` (isolated single-node replica set) |

> **Node requirement.** Vite 8.4.2 declares `engines.node: ^20.19.0 || >=22.12.0`. Use Node 20.19+ (or 22.12+) — a plain "Node 20" may be too old.

## 6. Application architecture

```mermaid
flowchart LR
    subgraph Client["React SPA (Vite :5173)"]
        Pages["Pages: Dashboard · Incidents<br/>IncidentDetail/Form · Analytics<br/>Account (Auth/Profile/Users)"]
        Ctx["Session context<br/>(JWT in sessionStorage)"]
        Hook["useResource hook<br/>(AbortController fetch)"]
        Pages --> Ctx
        Pages --> Hook
    end
    subgraph Server["Express API (:5000)"]
        MW["Helmet · CORS · rate limit<br/>authenticate (JWT + DB re-check)<br/>admin gate"]
        Routes["Routes<br/>auth · incidents · dashboard · users"]
        Svc["Incident service<br/>ownership · lifecycle<br/>counter · transactions"]
        Val["Validators (express-validator)"]
    MW --> Routes
        Routes --> Val
        Routes --> Svc
        Svc --> Models["Mongoose models<br/>User · Incident · Comment<br/>ActivityLog · Counter"]
    end
    DB[("MongoDB replica set / Atlas<br/>transactions + indexes")]
    Hook -->|"/api via Vite proxy<br/>Authorization: Bearer"| MW
    Ctx -->|"/api via Vite proxy"| MW
    Models --> DB
```

Requests flow Browser → Axios → Express routes → validation/JWT/role checks → service layer → Mongoose → MongoDB. The service layer owns permission re-checks, lifecycle transitions, incident-number allocation, and transaction boundaries; routes stay thin. Analytics are computed with aggregation facets. Data refreshes on navigation and after mutations (no sockets).

## 7. Project folder structure

```text
IncidentOps/
├── client/                      # Vite + React frontend (workspace)
│   ├── vite.config.js           # React + Tailwind plugins, /api proxy
│   └── src/
│       ├── main.jsx             # Root render: BrowserRouter + Session
│       ├── App.jsx              # Routes + Protected guards
│       ├── context/Session.jsx  # Auth state, toast notifications
│       ├── hooks/useResource.js # Abortable data-fetch hook
│       ├── services/api.js      # Axios instance, token + 401 interceptors
│       ├── layouts/Shell.jsx    # Sidebar/topbar application shell
│       ├── pages/               # Dashboard · Incidents · Account
│       └── components/          # charts · common UI · IncidentTable
├── server/                      # Express API (workspace)
│   ├── server.js                # Startup: JWT_SECRET gate, DB connect, listen
│   ├── app.js                   # Middleware, health route, error handler
│   ├── config/                  # database.js (connect) · domain.js (enums/transitions)
│   ├── middleware/auth.js       # authenticate · admin · sessionFor
│   ├── models/index.js          # Mongoose schemas + indexes
│   ├── routes/                  # auth · incidents · dashboard · users
│   ├── services/                # incidents.js (domain logic) · seed.js
│   ├── validators/index.js      # express-validator chains
│   ├── utils/http.js            # ok() / fail() response helpers
│   ├── scripts/                 # admin.js · seed.js · demo.js · run-tests.mjs
│   └── tests/                   # api.test.js · session.test.js · token-rejection.test.js
├── docs/                        # API, architecture, testing, security, audit, Code0 log
│   └── screenshots/             # dashboard.png · mobile-incidents.png
├── package.json                 # npm workspaces root (concurrently dev runner)
└── package-lock.json
```

## 8. MongoDB database design

Five collections, all with timestamps. Incident writes run inside multi-document transactions, which is why a **replica set is mandatory** (single-node replica sets are fine for local development).

| Collection | Key fields | Relationships |
| --- | --- | --- |
| `users` | `name`, unique `email`, `passwordHash` (select:false), `role` enum, `isActive`, `tokenVersion` (select:false) | Referenced by incidents/comments/activity |
| `incidents` | unique `incidentNumber` (`INC-####`), `title`, `description`, `category`/`priority`/`severity`/`environment` enums, `priorityRank` (hidden, for sorting), `status` (default `Open`), `reportedBy → users`, `assignedTo → users` (nullable), `resolvedAt`, `resolutionNotes` | 1 → many comments & activity; deleting an incident cascades to both in one transaction |
| `comments` | `incidentId → incidents`, `authorId → users`, `message` | Child of incident |
| `activitylogs` | `incidentId → incidents`, `userId → users`, `action`, `previousValue`/`newValue` (Mixed) | Append-only audit trail (createdAt only) |
| `counters` | `_id` (`'incident'`, `'user-access'`), `value` | Atomic `$inc` allocation of incident numbers; serialises admin-access changes |

**Domain enums** (`server/config/domain.js`): priorities `Critical/High/Medium/Low`; categories `Bug/Server/Database/API/Network/Security`; severities `Critical/Major/Minor`; environments `Production/Staging/Development`; statuses `Open/In Progress/Resolved/Closed` with transitions `Open→In Progress→Resolved→(Closed | In Progress)`.

**Indexes:** unique email and incident number; `createdAt`, `assignedTo+createdAt`, `priorityRank+createdAt`, `status+createdAt`, `category+createdAt` on incidents; `incidentId+createdAt` on comments and activity. Search escapes regex metacharacters and is length-bounded, though substring search can still scan — a documented limitation.

## 9. Installation prerequisites

| Requirement | Notes |
| --- | --- |
| **Node.js `^20.19.0` or `>=22.12.0`** | Required by Vite 8.4.2 (see §5). Verify with `node --version`. |
| npm | Ships with Node; workspaces are used (`client`, `server`). |
| MongoDB | Atlas cluster **or** a local replica set (§11). Standalone `mongod` will be rejected. |
| Optional | `mongosh` for the local replica-set setup; a preinstalled `mongod` binary to avoid test-time downloads (§16). |

```powershell
git clone https://github.com/raghuvaranpatlolla/IncidentOps.git
cd IncidentOps
npm install
```

## 10. Environment variable configuration

Copy `server/.env.example` to `server/.env`:

```ini
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/incidentops?replicaSet=rs0
CLIENT_ORIGINS=http://localhost:5173
JWT_SECRET=replace-with-at-least-32-random-characters
# TRUST_PROXY_HOPS=1        # only behind a known reverse proxy, matching its topology
```

| Variable | Required | Notes |
| --- | --- | --- |
| `JWT_SECRET` | ✅ (≥32 chars, not the placeholder) | Server refuses to start otherwise. Generate with PowerShell: `node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))'` (on bash, swap quote styles). Never commit `.env`. |
| `MONGODB_URI` | ✅ | Must include replica-set params locally (`?replicaSet=rs0`) or be an Atlas `mongodb+srv://…` URI. |
| `PORT` | default `5000` | API listen port. |
| `CLIENT_ORIGINS` | default localhost:5173 | Comma-separated exact origins allowed by CORS. |
| `TRUST_PROXY_HOPS` | optional | Set only behind a reverse proxy whose hop count you know. |
| `VITE_API_URL` | optional (client) | In `client/.env`; defaults to the `/api` Vite proxy. |
| `ADMIN_NAME/EMAIL/PASSWORD` | admin script only (§12) | Remove after provisioning. |
| `MONGOMS_SYSTEM_BINARY` | optional (tests/demo) | Path to a local `mongod` to skip downloads (§16). |

## 11. MongoDB replica set configuration

Incident create/update/delete and user-access changes use transactions, so MongoDB Atlas or a replica set is required. The server verifies this at startup (`hello` command) and fails fast otherwise.

**Windows (single-node local replica set)**

```powershell
# 1 — start mongod with a dedicated data directory (Terminal A)
New-Item -ItemType Directory -Force C:\data\db-incidentops
mongod --dbpath C:\data\db-incidentops --replSet rs0 --bind_ip localhost

# 2 — initialise the replica set (Terminal B)
mongosh --eval "rs.initiate()"

# 3 — wait until a PRIMARY exists, then check status
mongosh --quiet --eval "rs.status().members.map(m => m.stateStr)"
```

Then use the example URI (already in `.env.example`):
`mongodb://127.0.0.1:27017/incidentops?replicaSet=rs0`

If another MongoDB already occupies 27017, pick a free port and update both the replica-set config and the URI. **Atlas alternative:** create a database user scoped to this database, allow network access from your API host, and use its `mongodb+srv://` connection string.

## 12. Administrator account creation

Public registration always yields a Developer. Provision the first Admin from the server environment (password ≥8 chars, ≤72 UTF-8 bytes):

```powershell
# PowerShell (session only) — remove afterwards
$env:ADMIN_NAME  = "Your Name"
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD = "<strong-password>"
npm run admin -w server
Remove-Item Env:ADMIN_NAME, Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
```

```bash
# bash
ADMIN_NAME="Your Name" ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='<strong-password>' \
  npm run admin -w server
```

Or temporarily place these in the ignored `server/.env`, run `npm run admin -w server`, then delete them. The script (`server/scripts/admin.js`) validates input, hashes with bcrypt (cost 12), creates the Admin, and reports "Email already in use" on duplicates. Afterwards, sign in and use **User management** to promote other accounts.

## 13. Startup commands

```bash
npm run dev        # root: server (:5000, --watch) + client (:5173) via concurrently
npm run dev -w client    # client only  → http://localhost:5173
npm run dev -w server    # API only     → http://localhost:5000
npm run build            # production client build (client/dist)
npm test                 # Jest suite on an isolated replica set (§16)
npm run seed -w server   # optional sample data (needs Admin + a Developer first)

# Disposable demo (no local MongoDB setup needed): in server/, run
node scripts/demo.js     # spins up an in-memory seeded replica set on loopback,
                         # prints temporary admin/developer credentials; Ctrl+C stops it.
                         # Pair with: npm run dev -w client   (from the root)
```

In development the Vite proxy forwards `/api` to `http://127.0.0.1:5000`. For production, serve `client/dist` behind your host and point `VITE_API_URL` at the deployed API base (including `/api`). Deployment notes (Atlas/Render/Vercel) are in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and the [API reference](docs/API_DOCUMENTATION.md) — no live deployment URL is claimed for this submission.

## 14. REST API documentation

Base URL: `http://localhost:5000/api`. JSON in/out. Except for public routes, send `Authorization: Bearer <token>`. Success: `{ success, message, data }`; errors: `{ success: false, message, errors? }` (200 read/update · 201 create · 400 validation · 401 unauthenticated · 403 forbidden · 404 missing · 409 conflict · 429 rate-limited · 500 unexpected · 503 health).

| Method & path | Access | Behaviour |
| --- | --- | --- |
| `GET /health` | Public | `{ status: "healthy" }` or 503 if DB unavailable |
| `POST /auth/register` | Public | `name, email, password` → creates **Developer**, returns `{ token, user }` (201) |
| `POST /auth/login` | Public | `email, password` → `{ token, user }` |
| `GET /auth/me` | Authenticated | Current user profile |
| `POST /auth/logout` | Authenticated | Increments `tokenVersion` — revokes **all** tokens for the user |
| `GET /incidents` | Authenticated | Query: `search, priority, status, category, assignee (me\|unassigned\|id), sort (newest\|oldest\|priority), page, limit (≤50)` → `{ items, total, page, pages }` |
| `POST /incidents` | Authenticated | Required fields (see example below) → 201 with populated incident |
| `GET /incidents/:id` | Authenticated | Incident with reporter/assignee names |
| `PATCH /incidents/:id` | Reporter or Admin | Partial update of editable fields |
| `DELETE /incidents/:id` | **Admin** | Deletes incident + comments + activity (one transaction) |
| `PATCH /incidents/:id/status` | Assignee or Admin | `status` must be a legal transition; optional `resolutionNotes` (≤5000) |
| `PATCH /incidents/:id/assign` | **Admin** | `assignedTo`: active Developer ObjectId or `null` |
| `GET /incidents/:id/comments` | Authenticated | Newest first, author names populated |
| `POST /incidents/:id/comments` | Authenticated | `message` 1–1000 chars → 201 |
| `GET /incidents/:id/activity` | Authenticated | Audit trail, newest first |
| `GET /dashboard/stats` | Authenticated | Counts, status/priority/category distributions, avg resolution hours, 5 recent |
| `GET /dashboard/analytics` | Authenticated | Distributions, 30-day UTC trend, avg resolution, per-developer workload |
| `GET /users/directory` | Authenticated | Active developers (`_id`, `name`) for assignment dropdowns |
| `GET /users` | **Admin** | All users (no password hashes — `select:false`) |
| `PATCH /users/:id/role` | **Admin** | `role`: `Admin` \| `Developer`; blocked if target has assignments; self-change → 409 |
| `PATCH /users/:id/status` | **Admin** | `isActive`: strict JSON boolean; blocked if target has assignments |

```json
POST /api/incidents
{
  "title": "API gateway failure",
  "description": "Checkout requests return HTTP 502.",
  "priority": "Critical",
  "category": "API",
  "severity": "Major",
  "environment": "Production",
  "affectedService": "Checkout",
  "reproductionSteps": "Submit a new checkout request."
}
```

Auth endpoints are rate-limited (30 attempts / 15 min). Register/login validators enforce name 2–50 chars, email format (lower-cased), and password ≥8 chars / ≤72 UTF-8 bytes (bcrypt limit).

## 15. Screenshots

### Login page

![Login page](docs/screenshots/LoginPage.png)

### User registration

![User registration](docs/screenshots/RegistrationPage.png)

### Application dashboard

![Application dashboard](docs/screenshots/dashboard.png)

### Incident listing

![Incident listing](docs/screenshots/AllIncidents.png)

### Create incident form

![Create incident form](docs/screenshots/CreatIncident.png)

### Incident details

![Incident details](docs/screenshots/IncidentDetails.png)

### Incident history

![Incident history](docs/screenshots/IncidentHistory.png)

### Activity history

![Activity history](docs/screenshots/ActivityHistory.png)

### Analytics dashboard

![Analytics dashboard](docs/screenshots/AnalyticsDashboard.png)

### Mobile responsive view

![Mobile responsive view](docs/screenshots/mobile-incidents.png)

## 16. Automated testing and verified results

The Jest + Supertest suite runs against an **isolated in-memory MongoDB replica set** (`mongodb-memory-server`) — it never touches the application database. Suites: `api.test.js` (TC-01…TC-19 workflow + user management/session revocation), `session.test.js` (JWT claims/expiry unit test), and `token-rejection.test.js` (added during the RBAC review).

**Independently verified results**

| Metric | Result |
| --- | --- |
| Test suites | **3 / 3 passed** |
| Test cases | **25 / 25 passed** |
| Failed | 0 |
| Pass rate | 100% |
| Execution time | 8.967 seconds |
| Database | Isolated MongoDB replica set used |

The four additional JWT rejection tests prove the middleware returns **401** for an **expired** token, a **malformed** token, a token signed with an **incorrect secret**, and an **unsigned** (`alg: none`) token.

**Windows PowerShell — reuse an installed `mongod` (skip downloads):**

```powershell
$env:MONGOMS_SYSTEM_BINARY = (Get-Command mongod).Source
npm test
```

`MONGOMS_SYSTEM_BINARY` tells the test helper to reuse your installed `mongod` instead of downloading another binary, so the test run works offline and uses **your** MongoDB version. It does **not** guarantee the warning disappears: the helper may still print a version-mismatch warning if your local `mongod` differs from the version it expected from a download — that warning is informational, not a test failure. See [`docs/TESTING.md`](docs/TESTING.md) for manual checks (Postman collection, TC-20 responsive pass) — items there are labelled verified vs. documented-but-unverified, and no interactive Postman run is claimed.

## 17. Production build results

**Independently verified**

| Metric | Result |
| --- | --- |
| Vite version | 8.4.2 |
| Build status | ✅ Successful |
| Modules transformed | 2887 |
| Build duration | 837 ms |
| JavaScript bundle | 820.64 kB |
| Gzip JavaScript size | 245.32 kB |

The previously incompatible object-based `manualChunks` configuration (unsupported by Vite 8.4.2) was removed; Vite's default code splitting is used. The bundle still exceeds the recommended 500 kB chunk size — see [§21](#21-known-limitations-and-future-enhancements).

## 18. Security implementation and audit results

**Controls**

- **Passwords:** bcryptjs cost 12; hashes `select:false` so they never serialise; login failures return a generic 401.
- **JWT:** HS256-only sign/verify (`algorithms: ['HS256']` blocks `alg` confusion/`none`), 8-hour expiry, payload limited to `sub` + `version`.
- **Server-side re-validation:** every authenticated request re-loads the user and checks `isActive` and `tokenVersion` — deactivation, logout, and role/status changes revoke existing tokens immediately (defence beyond stateless JWT).
- **RBAC + ownership:** admin middleware on assign/delete/user-management; service-layer reporter/assignee checks inside transactions; self-role-change guard; last-admin serialisation via the `user-access` counter.
- **Input validation:** `express-validator` chains on every route (enums, lengths, ObjectId formats, strict booleans); literal-escaped, length-capped search; 64 kB JSON body limit.
- **Platform:** Helmet headers, origin-allowlist CORS, auth rate limiting (30/15 min), generic 500 messages (no stack leakage), `JWT_SECRET` ≥32 chars enforced at startup, secrets only via `.env` (ignored by git).

**Audit results (independently verified)**

| Category | Count |
| --- | --- |
| Production dependency vulnerabilities | **0** |
| Development dependency vulnerabilities | 18 moderate |
| High severity | 0 |
| Critical severity | 0 |

The 18 moderate advisories are development-only tooling; no high/critical findings. Details: [`docs/SECURITY_REVIEW.md`](docs/SECURITY_REVIEW.md).

## 19. AI-assisted development using Code0

The initial IncidentOps application was built with **Codex**. **Code0** (in VS Code) was then used as an engineering partner for review, debugging, and test hardening:

- **What worked well:** reading the whole repository before acting; producing a plan with verification steps for the build fix; writing targeted regression tests (JWT rejection) rather than changing working authorization logic; reconciling claims against git evidence.
- **Limitations encountered:** one early review session proposed source edits that were not retained — the evidence log now records that honestly instead of crediting unverified changes. Counts in the log were corrected from inconsistent values to the four activities actually evidenced.
- **Principle applied:** never fabricate results. Every number in this README is either (a) supplied as independently verified, or (b) labelled as documented/unverified (e.g., manual browser checks, Postman import).

Full prompt-by-prompt evidence: [`docs/CODE0_USAGE.md`](docs/CODE0_USAGE.md).

## 20. Four Code0 development activities

| # | Activity | Outcome |
| --- | --- | --- |
| 1 | **Full-stack code quality review** — architecture, separation of concerns, components, validation, error handling, queries | Review completed; codebase confirmed well-layered. Proposed source edits from that session were **not retained** (verified via git), so the activity is credited as review-only — see evidence log. |
| 2 | **Vite production build debugging** — Vite 8.4.2 rejected the object-based `manualChunks` config | Removed the incompatible block, preserved React/Tailwind plugins and the `/api` proxy; build verified successful (2887 modules, 837 ms). |
| 3 | **RBAC security review + JWT rejection tests** — all seven access-control requirements audited | No bypass found; no authorization logic changed. Added 4 token-rejection tests (expired/malformed/wrong-secret/unsigned → 401), closing a coverage gap. Suite: 3/3 suites, 25/25 tests. |
| 4 | **MongoDB performance review** — schemas, indexes, aggregations, search, pagination, transactions | Static audit plus read-only `explain()` verification on the 6-incident local replica set: exact lookup `EXPRESS_IXSCAN`, status filter `IXSCAN`, substring search `COLLSCAN`, list sorts `SORT`+`COLLSCAN` (missing `_id` tiebreaker). No code changed; recommendations pending scale measurement. |

## 21. Known limitations and future enhancements

**Known limitations**

- JavaScript bundle (820.64 kB / gzip 245.32 kB) **exceeds the recommended 500 kB chunk size**; route-level code splitting and chart lazy-loading are future work.
- **18 moderate** development-dependency advisories; none high/critical, none in production dependencies.
- Mongoose 9 deprecation warning (`new` option → `returnDocument: 'after'`) appears during tests; harmless but should be cleaned up.
- MongoDB test-binary version mismatch warning may appear when the test helper downloads `mongod`; setting `MONGOMS_SYSTEM_BINARY` (§16) reuses your local binary instead of downloading, but does not necessarily eliminate the warning.
- Literal substring **search can scan** the collection despite escaping/length caps; no text index.
- No real-time updates: data refreshes on navigation and after mutations (no sockets).
- No deployment URL is claimed for this submission; hosted verification was out of scope.

**Future enhancements**

- Lazy-load routes/charts (`React.lazy`, dynamic `import()`) and revisit chunking with Vite's supported `codeSplitting` options to get under 500 kB.
- Update the `findOneAndUpdate` call to `returnDocument: 'after'`; refresh dev dependencies to clear moderate advisories.
- Add a MongoDB text index or Atlas Search for scalable search; consider cursor pagination.
- Optional: notifications (email/Slack), attachments, CSV export, SLA timers, and WebSocket/SSE live updates.

Manual browser experiences (dashboard rendering at 1440 px, the TC-20 390 px responsive pass, and the cross-role flow at 820 px) are **documented in [`docs/TESTING.md`](docs/TESTING.md) as recorded checks, not re-verified in the final audit** — please treat them as claims-to-retry rather than measured results.

## 22. Developer information and license

**Developer:** Raghuvaran Patlolla
**GitHub:** <https://github.com/raghuvaranpatlolla/IncidentOps>
**Assessment:** Frigga Cloud — Software Developer Intern technical assessment

Licensed under the [MIT License](LICENSE) © 2026 Raghuvaran Patlolla.
