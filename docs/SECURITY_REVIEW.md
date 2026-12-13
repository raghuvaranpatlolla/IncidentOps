# Security Audit

## Production Dependency Vulnerabilities

- **Count**: 0
- **Status**: No production dependency vulnerabilities found

## Development Dependency Vulnerabilities

- **Count**: 18 moderate
- **Status**: 18 moderate security advisories detected; no high or critical vulnerabilities
- **Note**: These are development-only dependencies; they do not affect production deployment risk

## Vulnerability Summary

| Severity | Count |
| --- | --- |
| High | 0 |
| Critical | 0 |
| Moderate | 18 |
| Low | 0 |

## Recommendations

- Monitor the 18 moderate development dependency advisories for any escalation to high/critical severity
- Consider updating development dependencies before production deployment if any advisories are resolved
- No immediate action required for production security

## Independent Verification

- Production dependency scan performed as part of final project audit
- No high or critical vulnerabilities detected in production build
- **Re-verified 14 Dec 2026 (AI-executed):** `npm audit --omit=dev` → 0 vulnerabilities. Full `npm audit` → 18 moderate, all under Jest dev tooling (`glob <=14.0.5`, `minimatch 7.0.0–11.0.7` via `@jest/*`/`test-exclude`); fix requires a Jest downgrade (breaking) — not applied. No production dependency affected.
- **Credential hygiene (same review):** `git ls-files` shows no `.env` tracked (only `.env.example`); `git log --all --full-history -- "**/.env"` is empty; docs/Postman contain only field names and `{{variable}}` placeholders — no secret values. Screenshots contain no credentials.
- **Implementation notes:** HS256-only JWT + `tokenVersion` revocation + DB re-validation per request; bcrypt cost 12; Helmet/CORS allowlist/64 kB body cap/auth rate-limit (30/15 min); generic 500 responses; startup `JWT_SECRET` ≥32 gate. Minor note: login returns before bcrypt compare for missing/inactive users (generic message retained; timing tell only).