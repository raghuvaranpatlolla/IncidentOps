# Final Project Audit

## Project

IncidentOps 1.0 — MERN incident and bug tracking application for the Frigga Cloud Software Developer Intern technical assessment.

- **Developer:** Raghuvaran Patlolla
- **GitHub:** https://github.com/raghuvaranpatlolla/IncidentOps
- **Development note:** the initial application was developed using Codex; Code0 was subsequently used for review, debugging, and testing (see [Code0 Usage Evidence](CODE0_USAGE.md)).

## Backend Automated Testing — Independently Verified

- Test suites: **3 passed out of 3**
- Test cases: **25 passed out of 25** (21 original + 4 JWT rejection tests added during the RBAC review)
- Failed tests: **0**
- Pass rate: **100%**
- Execution time: **8.967 seconds**
- Database: isolated in-memory MongoDB replica set used for all tests
- Additional coverage: expired token, malformed token, incorrect signing secret, and unsigned (`alg: none`) token are each rejected with 401

## Frontend Production Build — Independently Verified

- Vite version: **8.4.2** (Node requirement: `^20.19.0 || >=22.12.0`)
- Build status: **Successful**
- Modules transformed: **2887**
- Build duration: **837 ms**
- JavaScript bundle: **820.64 kB**
- Gzip JavaScript size: **245.32 kB**
- Previous `manualChunks` configuration error resolved (block removed from `client/vite.config.js`; default code splitting used)

## Security Audit — Independently Verified

- Production dependency vulnerabilities: **0**
- Development dependency vulnerabilities: **18 moderate**
- High severity vulnerabilities: **0**
- Critical severity vulnerabilities: **0**

Security implementation highlights: bcrypt password hashing (cost 12, `select: false`), HS256-only JWT verification with server-side re-validation of `isActive` and `tokenVersion` on every request, admin-gated assignment/deletion/user-management routes, service-layer ownership checks inside transactions, `express-validator` input validation, Helmet/CORS/rate-limiting, and a startup `JWT_SECRET` length gate. See [Security Review](SECURITY_REVIEW.md).

## RBAC Verification Summary

- Public registration ignores any supplied role and always creates a Developer.
- Incident assignment and deletion are Admin-only.
- User listing, role changes, and activation changes are Admin-only; admins cannot change their own access.
- Deactivated users and revoked tokens (`tokenVersion` mismatch after logout/role/status change) are rejected with 401.
- Incident detail edits require the reporter or an Admin; status changes require the assignee or an Admin.
- Four automated JWT rejection tests close the previously untested expired/malformed-token coverage gap.

## Known Limitations — Verified

- JavaScript bundle (820.64 kB) exceeds the recommended 500 kB chunk size.
- Development dependencies have 18 moderate security advisories (0 production, 0 high/critical).
- Mongoose deprecation warning (`new` option → `returnDocument: 'after'`) during tests.
- MongoDB test binary version mismatch warning unless `MONGOMS_SYSTEM_BINARY` is set locally.

## Manual Browser Checks — Documented (Unverified in Final Audit)

These were recorded during development and are **not** re-verified claims of this audit:

- Chromium desktop dashboard renders seeded counts/charts at 1440 px.
- TC-20 responsive check at 390 px: navigation, filtering, and creation without horizontal overflow.
- Cross-role flow at 820 px: admin comment/assignment; developer status update and activity timeline.
- Postman collection JSON validated; no interactive run recorded.

## Architecture Summary

React SPA → Axios (sessionStorage JWT) → Express REST API → Mongoose → MongoDB replica set (transaction-required).

- Routes delegate to services; models define schemas and indexes.
- JWT auth with server-side user verification; `tokenVersion` revocation on logout and role/status change.
- Incident service enforces ownership/role checks, lifecycle transitions, and atomic counter allocation.
- Dashboard/analytics use aggregation facets; data refreshes on navigation/mutation (no sockets).

## Release Readiness

Domain logic, auth, validation, and transaction boundaries are consistent. Client and server build and test successfully under the verified configurations above.

Outstanding items are limitations, not blockers: bundle-size optimisation, development-dependency updates, the Mongoose deprecation warning, and test binary version alignment. Deployment documentation and manual checks are provided for reviewer use; no live deployment URL is claimed.
