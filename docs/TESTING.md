# Testing

The integration suite exercises TC-01–TC-19 with Jest, Supertest, and a disposable MongoDB replica set. Run `npm test`. For a preinstalled local MongoDB binary on Windows PowerShell, use `$env:MONGOMS_SYSTEM_BINARY = (Get-Command mongod).Source` before running the tests.

## Verified locally

| Check | Result |
| --- | --- |
| Production Vite build | Passed |
| Jest + Supertest with MongoDB 8.0.9 | 21 passed (20 API tests and 1 JWT unit test) |
| Chromium desktop dashboard | Seeded MongoDB counts and charts rendered at 1440 px |
| TC-20 responsive browser check | At 390 px, navigation, priority filtering, and incident creation worked without page-wide horizontal overflow |
| Cross-role browser flow | Admin posted a comment and assigned the incident; Developer opened it, updated status, and saw the recorded activity at 820 px |
| Postman | Collection JSON validated; interactive Postman run not performed |

See [desktop dashboard](screenshots/dashboard.png) and [mobile incident list](screenshots/mobile-incidents.png).

## Manual checks

1. Import [the Postman collection](postman_collection.json). Register or log in, then create an incident to populate the token and incident ID variables. For admin requests, sign in with your provisioned admin credentials. Try an invalid token, invalid ID, and illegal lifecycle transition.
2. TC-20: test at 390 px, tablet and desktop widths. Open and close navigation, submit the report form, filter the incident list, and confirm wide tables scroll within the table region. Repeat keyboard navigation and check focus on confirmation dialogs.
3. Use separate sessions to verify that the admin can assign a Developer; the assignee can resolve the incident but cannot delete or reassign it. Verify comments and the activity timeline after refreshing.
4. Check dashboard statistics before and after reporting and resolving an incident.

## Known limits

The application refreshes data on navigation and after mutations, not through a socket. The 500 ms performance target requires measurement in the deployment environment; it is not guaranteed by the integration suite. Hosted URLs and real Code0 evidence are separate from local application verification.
