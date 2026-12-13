# Testing

The integration suite exercises TC-01–TC-19 with Jest, Supertest, and a disposable MongoDB replica set (`mongodb-memory-server`). Run it with `npm test` from the repository root (or `npm test -w server`). The suite never touches the application database.

**Windows PowerShell — reuse an installed `mongod` and skip downloads:**

```powershell
$env:MONGOMS_SYSTEM_BINARY = (Get-Command mongod).Source
npm test
```

## Independently verified results

### Backend automated testing

- Test suites: **3 passed out of 3** (`api.test.js`, `session.test.js`, `token-rejection.test.js`)
- Test cases: **25 passed out of 25** (20 API workflow tests + 1 JWT unit test + 4 JWT rejection tests)
- Failed tests: **0**
- Pass rate: **100%**
- Execution time: **8.967 seconds** (developer-supplied); re-run this session (AI-executed): **8.646 seconds**, same 25/25 result, isolated replica set with system mongod 8.0.9 (the "Possible version conflict: SystemBinary 8.0.9 vs Requested 8.3.16 — Using SystemBinary!" warning printed, confirming `MONGOMS_SYSTEM_BINARY` does not suppress it)
- Database: isolated in-memory MongoDB replica set used for all tests

The four JWT rejection tests (added during the RBAC security review) verify that the authentication middleware returns **401** for an expired token, a malformed token, a token signed with an incorrect secret, and an unsigned (`alg: none`) token.

### Frontend production build

- Vite version: **8.4.2**
- Build status: **Successful**
- Modules transformed: **2887**
- Build duration: **837 ms**
- JavaScript bundle: **820.64 kB**
- Gzip JavaScript size: **245.32 kB**

The previously incompatible object-based `manualChunks` configuration was removed from `client/vite.config.js`; Vite's default code splitting is used. The bundle still exceeds the recommended 500 kB chunk-size guidance. (Re-verified this session: build successful, 2887 modules, identical asset sizes; duration 1.22 s on this machine vs. the supplied 837 ms — hardware variance, same output.)

### Security audit

- Production dependency vulnerabilities: **0**
- Development dependency vulnerabilities: **18 moderate**
- High severity vulnerabilities: **0**
- Critical severity vulnerabilities: **0**

See [Security Review](SECURITY_REVIEW.md) and [Final Project Audit](FINAL_PROJECT_AUDIT.md).

## Recorded manual checks (documented, not re-verified in the final audit)

The following were recorded during development and are **not** independently re-verified claims:

| Check | Recorded result |
| --- | --- |
| Chromium desktop dashboard | Seeded MongoDB counts and charts rendered at 1440 px |
| TC-20 responsive browser check | At 390 px, navigation, priority filtering, and incident creation worked without page-wide horizontal overflow |
| Cross-role browser flow | Admin posted a comment and assigned the incident; Developer opened it, updated status, and saw the recorded activity at 820 px |
| Postman | Collection JSON validated; interactive Postman run not performed |

See [desktop dashboard](screenshots/dashboard.png) and [mobile incident list](screenshots/mobile-incidents.png).

## Manual checks for reviewers

1. Import [the Postman collection](postman_collection.json). Register or log in, then create an incident to populate the token and incident ID variables. For admin requests, sign in with your provisioned admin credentials. Try an invalid token, invalid ID, and illegal lifecycle transition.
2. TC-20: test at 390 px, tablet and desktop widths. Open and close navigation, submit the report form, filter the incident list, and confirm wide tables scroll within the table region. Repeat keyboard navigation and check focus on confirmation dialogs.
3. Use separate sessions to verify that the admin can assign a Developer; the assignee can resolve the incident but cannot delete or reassign it. Verify comments and the activity timeline after refreshing.
4. Check dashboard statistics before and after reporting and resolving an incident.

## Known limitations

- JavaScript bundle exceeds the recommended 500 kB chunk size.
- Development dependencies have 18 moderate security advisories (0 production, 0 high/critical).
- Mongoose deprecation warning (`new` option → `returnDocument: 'after'`) during tests.
- MongoDB test binary version mismatch warning may appear when the helper downloads `mongod`; setting `MONGOMS_SYSTEM_BINARY` (see above) reuses your local binary instead of downloading, but does not necessarily eliminate the warning.
- The application refreshes data on navigation and after mutations, not through a socket. The 500 ms performance target requires measurement in the deployment environment; it is not guaranteed by the integration suite.
- Hosted URLs and real Code0 evidence are separate from local application verification.
