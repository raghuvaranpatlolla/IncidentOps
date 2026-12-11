# REST API

Base URL: `http://localhost:5000/api`. Send JSON with `Content-Type: application/json` and, except for public routes, `Authorization: Bearer <token>`.

| Method | Path | Request / behavior |
| --- | --- | --- |
| GET | /health | Public DB readiness check |
| POST | /auth/register | `name`, `email`, `password`; creates Developer |
| POST | /auth/login | `email`, `password`; returns token and user |
| GET | /auth/me | Current user |
| POST | /auth/logout | Revoke all tokens for the current user |
| GET | /incidents | `search`, `priority`, `status`, `category`, `assignee`, `sort`, `page`, `limit` |
| POST | /incidents | Create with required incident fields |
| GET | /incidents/:id | Incident details |
| PATCH | /incidents/:id | Partial update; reporter or Admin |
| DELETE | /incidents/:id | Admin only |
| PATCH | /incidents/:id/status | `status`, optional `resolutionNotes`; assignee or Admin |
| PATCH | /incidents/:id/assign | `assignedTo` active developer ObjectId or null; Admin only |
| GET | /incidents/:id/comments | Comment list |
| POST | /incidents/:id/comments | `message` (1–1,000 characters) |
| GET | /incidents/:id/activity | Audit trail |
| GET | /dashboard/stats | Counts, distributions, average resolution hours, recent incidents |
| GET | /dashboard/analytics | Distributions, UTC trend, resolution hours, workload |
| GET | /users/directory | Active developers’ names and IDs |
| GET | /users | Admin only |
| PATCH | /users/:id/role | `role`: Admin or Developer; Admin only |
| PATCH | /users/:id/status | `isActive`: JSON boolean; Admin only |

Incident creation example:

```json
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

Priorities: Critical, High, Medium, Low. Categories: Bug, Server, Database, API, Network, Security. Environments: Production, Staging, Development. Severities: Critical, Major, Minor. Assignee filters accept `me`, `unassigned`, or a developer ID. Sort accepts `newest`, `oldest`, or `priority`. List responses include `items`, `total`, `page`, and `pages` (limit defaults to 10, maximum 50).

Success responses use `{ "success": true, "message": "...", "data": ... }`. Errors use `{ "success": false, "message": "..." }` with optional `errors` entries containing `field` and `message`. Use 200 for reads/updates, 201 for creation, 400 for invalid input, 401 for invalid sessions, 403 for no permission, 404 for missing records, 409 for conflicts, 429 for rate limits, 500 for unexpected errors, and 503 for failed health checks.
