# IncidentOps 1.0 — Product requirements

**Developer:** Raghuvaran Patlolla · **Assessment:** Frigga Cloud · **Deadline:** December 14, 2026, 10:51 AM IST

IncidentOps replaces scattered bug reports with a common record of ownership, status, operational impact, and resolution. Developers, support engineers, and DevOps engineers share the Developer role; administrators manage accounts and assignment.

| Function | Developer | Admin |
| --- | --- | --- |
| View all incidents, dashboard, analytics, comments, history | Yes | Yes |
| Report and comment | Yes | Yes |
| Edit incident details | Own reports | Any |
| Change status | Assigned incidents | Any |
| Assign, delete, manage users | No | Yes |

## Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Open
    Open --> InProgress
    InProgress --> Resolved
    Resolved --> InProgress: Reopen
    Resolved --> Closed
```

Reports have unique references, priority, severity, category, environment, a description, and optional affected service and reproduction steps. The incident list supports literal search, filtering, sorting, and pagination. Dashboard and analytics use stored data; the app does not use hardcoded fallback statistics.

Release scope includes authentication, CRUD, role-based workflows, assignment, comments, history, charts, pagination, tests, and setup documentation. Socket updates, CSV export, notifications, attachments, and SLA tracking are out of scope. The target is under 500 ms for normal demo workloads; this is not a measured SLA.
