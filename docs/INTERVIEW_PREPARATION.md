# Interview Preparation — IncidentOps

Project-specific questions and answers based on the **actual implementation** in this repository. Use these to demonstrate independent understanding of the system you submitted.

## 1. Project overview

**Q: What is IncidentOps and why did you build it?**
A: It's a MERN incident/bug tracking app. Teams report incidents with priority, severity, category, and environment; admins assign them to developers; assignees move them through a governed lifecycle (`Open → In Progress → Resolved → Closed`, with reopen). Every change writes an audit record. The problem: scattered reports with no single owner/status/history.

**Q: Who are the users and what can they do?**
A: Two roles. **Developers** register publicly, report incidents, comment, edit their own reports, and update status of incidents assigned to them. **Admins** (provisioned out-of-band, never via public registration) can do everything plus assign/unassign, delete incidents, and manage user roles/status.

## 2. Architecture

**Q: How is the code organised?**
A: npm workspaces: `client/` (Vite+React) and `server/` (Express). Server is layered: routes (thin, HTTP) → validators → services (domain logic, permissions, transactions) → Mongoose models → MongoDB. Client: pages → `useResource` hook → Axios service → session context. The service layer owns the rules so routes stay declarative.

**Q: Why a service layer instead of putting logic in routes?**
A: Ownership checks, lifecycle transitions, counter allocation, and transaction boundaries are shared by create/update/comment paths. Centralising them in `server/services/incidents.js` avoids duplication and keeps the permission logic testable in one place.

**Q: Why does data refresh on navigation instead of real time?**
A: Scope decision for this assessment. `useResource` refetches on mount/path change and after mutations via `reload()`. Sockets were explicitly out of scope; the trade-off is documented.

## 3. React implementation

**Q: How does the frontend fetch data and handle races?**
A: `useResource(path)` wraps Axios with an `AbortController`; on unmount/path change it aborts, and the response is only applied if the path+version still match current state. Loading/error/empty states render through the shared `Resource` component.

**Q: How is auth state managed on the client?**
A: `Session` context stores the JWT in `sessionStorage`, restores the user via `GET /auth/me`, and shows toasts. An Axios interceptor attaches the token and, on 401, clears it and fires an `incidentops:expired` event. Route guards (`Protected`) redirect unauthenticated users and gate the admin-only Users page — but the real enforcement is server-side.

**Q: How are forms validated?**
A: Client checks mirror server rules (title ≥5 chars, description ≥10, password ≤72 UTF-8 bytes for bcrypt) for fast feedback, but `express-validator` on the server is authoritative. The incident editor also hides edit UI from non-reporters/non-admins.

## 4. Express REST APIs

**Q: Walk me through the API surface.**
A: Auth (`register/login/me/logout`), incidents (list with search/filter/sort/paginate, create, get, patch details, patch status, patch assign, delete, comments GET/POST, activity GET), dashboard (`stats`, `analytics`), users (`directory`, list, role, status), plus `GET /health`. Responses use a uniform `{success, message, data}` envelope; errors carry `field`+`message` entries.

**Q: How is error handling structured?**
A: Routes throw via `fail(status, message)`; a central error middleware maps duplicate-key (11000) and optimistic-concurrency `VersionError` to 409, passes through known 4xx messages, and hides 5xx details behind "Internal server error" while logging name/code.

**Q: What middleware protects the API?**
A: Helmet headers, CORS origin allowlist (`CLIENT_ORIGINS`), 64 kB JSON limit, auth rate limiting (30 attempts/15 min on register+login), then per-route `authenticate` (+ `admin` where required) and validators.

## 5. MongoDB schemas and indexes

**Q: Describe the collections.**
A: `users` (unique email, `role` enum, `isActive`, `tokenVersion`, `select:false` password hash), `incidents` (unique `incidentNumber`, enum fields, hidden `priorityRank` for sorting, `reportedBy`/`assignedTo` refs, `resolvedAt`), `comments` and `activitylogs` (child refs to incident+actor), and `counters` for atomic number allocation.

**Q: Which indexes exist and why?**
A: Unique email + incident number; incident indexes on `createdAt`, `{assignedTo,createdAt}`, `{priorityRank,createdAt}`, `{status,createdAt}`, `{category,createdAt}`; `{incidentId,createdAt}` on comments/activity. These cover the list filters/sorts and child lookups.

**Q: What did the performance review find about indexes?**
A: (From the verified read-only `explain()` run on the 6-incident local dataset:) exact `incidentNumber` lookup uses `EXPRESS_IXSCAN` (1 doc/1 key); equality `status` filter uses `IXSCAN`; activity by `incidentId` uses `IXSCAN`. But substring `$regex` search is a `COLLSCAN` (unanchored regex can't use a B-tree), and the list sorts hit `SORT` over `COLLSCAN` because the sort includes `_id` but the indexes don't. `$indexStats` shows the auth `_id_` lookup dominates users (211 ops) and most incident indexes were unused at demo scale. Honest caveat: 6 incidents prove plan *shape*, not production timing.

## 6. Transactions and replica sets

**Q: Why does IncidentOps require a replica set?**
A: Incident create/update/delete and user-access changes use multi-document transactions (incident + activity record commit atomically; delete cascades comments/activity). Transactions require a replica set or Atlas cluster, so `connect()` verifies via the `hello` command and fails fast on standalone MongoDB.

**Q: How are incident numbers allocated safely?**
A: Outside the transaction, an atomic `Counter` `$inc` reserves the next sequence (`INC-0001`…), then the incident is created in a transaction. Reserving outside avoids first-upsert races on transaction retry; cancelled creates can leave gaps, which is acceptable for references.

**Q: How is optimistic concurrency used?**
A: The Incident schema sets `optimisticConcurrency: true`; concurrent edits raise `VersionError`, mapped to 409 "Record changed. Reload and try again."

## 7. JWT authentication

**Q: How does auth work end to end?**
A: Login verifies bcrypt and returns an HS256 JWT (8 h expiry) carrying `sub` (user id) + `version` (`tokenVersion`). Every protected request re-loads the user from the DB and checks `isActive` and version match — so logout, deactivation, or role/status change revokes tokens immediately, unlike pure stateless JWT.

**Q: What token attacks are defended?**
A: `jwt.verify` restricts `algorithms: ['HS256']`, blocking `alg:none`/confusion. Automated tests (added in the RBAC review) prove expired, malformed, wrong-secret, and unsigned tokens all return 401. Passwords are hashed with bcrypt cost 12 and never serialised (`select:false`).

## 8. RBAC

**Q: How are Admin vs Developer permissions enforced?**
A: Server-side, in three layers: route middleware (`admin` on assign/delete/user-management), service-layer ownership checks inside transactions (details: reporter-or-admin; status: assignee-or-admin), and guards (admins can't change their own role/status; developers with assignments can't be promoted/deactivated until reassigned). Public registration ignores any supplied role and always creates a Developer — verified by TC-01.

**Q: What did the RBAC review change?**
A: No authorization logic — no bypass was found. It added the four JWT-rejection tests to close a coverage gap (only missing-token was tested before).

## 9. Testing

**Q: How are tests structured?**
A: Jest + Supertest against an isolated in-memory single-node replica set (`mongodb-memory-server`) — never the application DB. `api.test.js` covers TC-01…TC-19 workflow plus user management/session revocation; `session.test.js` checks JWT claims/expiry; `token-rejection.test.js` checks invalid-token handling. Latest run: 3/3 suites, 25/25 tests passed.

**Q: What is NOT covered by automated tests?**
A: Browser-level flows (responsive TC-20, cross-role UI) are documented manual checks, not automated; no interactive Postman run is claimed. Being explicit about this matters more than overselling coverage.

## 10. Security

**Q: Summarise the security posture.**
A: bcrypt (cost 12, ≤72-byte password cap enforced both sides), HS256-only JWT + DB re-validation + `tokenVersion` revocation, server-side RBAC/ownership, `express-validator` everywhere, Helmet, CORS allowlist, auth rate limiting, 64 kB body cap, generic 500s, startup `JWT_SECRET` ≥32-char gate, `.env` git-ignored and never committed. `npm audit`: 0 production vulnerabilities; 18 moderate in dev-only Jest tooling (`glob`/`minimatch`), 0 high/critical.

**Q: Known security trade-offs?**
A: Login short-circuits before bcrypt for missing/inactive users (generic message, but a minor timing tell); sessionStorage JWT is XSS-exposed by design choice (httpOnly-cookie alternative noted); search regex is escaped/length-capped but still scans.

## 11. Code0 activities

**Q: What did you use Code0 for, honestly?**
A: The app was initially built with Codex. Code0 was used afterwards for: (1) a full-stack quality review — suggestions were treated as hypotheses; checked against git history, **none of its proposed source edits was retained**, and the log says so; (2) Vite build debugging — removed the unsupported `manualChunks` block (retained, commit `4ea0cf2`); (3) RBAC review — verified all seven requirements, added JWT-rejection tests, changed no auth logic; (4) MongoDB performance review — static audit plus read-only `explain()` verification; no code changed, recommendations pending scale data.

**Q: What AI recommendations did you reject and why?**
A: Activity 1's proposed source edits (custom error class, session-init change, aggregation "fix", etc.) — rejected/not retained because inspection showed the current code was already correct (e.g., `dashboard.js` already calls `group()` properly) and no defect was confirmed. Activity 3's implicit "harden the auth logic" — rejected because tests proved the logic correct. Activity 4's R1–R9 — deferred, not rejected: they need dataset-scale measurements first.

## 12. Project challenges

**Q: What was hardest?**
A: (a) Transaction design — allocating incident numbers race-free while keeping create+activity atomic; (b) session revocation semantics — stateless JWT vs immediate revocation led to the `tokenVersion` + DB re-check design; (c) the replica-set requirement complicating local setup/tests (solved with `mongodb-memory-server` for tests and a documented single-node replica set for dev); (d) Vite 8 dropping object-form `manualChunks`.

## 13. Known limitations

**Q: What are the honest limitations?**
A: JS bundle 820.64 kB exceeds the 500 kB guidance (no route-level splitting yet); substring search `COLLSCAN`s; list sorts lack `_id`-tiebreaker indexes; dashboard `$facet` scans the collection per request; comments/activity endpoints are unbounded; Mongoose `new`-option deprecation warning; 18 moderate dev-dependency advisories; no real-time updates; no deployment URL claimed.

## 14. Future improvements

**Q: What would you do next with more time?**
A: Measure first (seed 10k–100k incidents, `explain()`/profiler), then: add `_id` tiebreaker + ESR index candidates proven by plans; text index or Atlas Search; keyset pagination; paginate comments/activity; cache/pre-aggregate dashboard stats; lazy-load routes/charts to cut bundle size; `returnDocument:'after'` cleanup; httpOnly-cookie session option; then re-audit.
