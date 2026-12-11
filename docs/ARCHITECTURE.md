# Architecture

```mermaid
flowchart LR
    Browser["React + React Router"] --> Axios["Axios / session context"]
    Axios --> API["Express routes"]
    API --> Rules["JWT, role checks, input validation"]
    Rules --> Service["Incident service and analytics queries"]
    Service --> Models["Mongoose models"]
    Models --> DB[("MongoDB replica set / Atlas")]
```

- React pages use reusable tables, forms, state indicators, charts and a protected layout. Axios attaches a session-scoped JWT.
- Express authenticates against the current user record, then enforces ownership or role server-side. JWTs expire after eight hours; logout and account changes revoke prior sessions.
- The incident service owns permissions, lifecycle transitions, number allocation, and transaction boundaries. Atomic counter increments reserve references; cancelled creations can leave gaps.
- Incidents reference reporting and assigned users. Comments and activity reference the incident and actor. Deleting an incident deletes those dependent records in the same transaction.
- A developer with existing assignments cannot be promoted or deactivated before incidents are reassigned or unassigned. Admins cannot change their own access.
- Indexes cover unique emails/references, recent records, assignment, category, status and priority sorting. Literal substring search is escaped and bounded in length but can scan records.
- Analytics uses UTC day buckets and the latest completed resolution for currently resolved/closed incidents. Reopening resets the current resolution time; history retains action timestamps.
- The API refreshes data on page load/navigation and after successful mutations, not via sockets.
