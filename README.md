# IncidentOps

IncidentOps 1.0 is a MERN incident and bug tracking application by Raghuvaran Patlolla for the Frigga Cloud technical assessment. Report incidents, assign ownership, track resolution, and review operational metrics from MongoDB.

## Run locally

Requires Node.js 20+, npm, and MongoDB Atlas or a local MongoDB replica set. Incident changes and their history are saved in the same transaction, so standalone MongoDB is not supported.

1. Run `npm install` from this directory.
2. Copy `server/.env.example` to `server/.env`. Set `MONGODB_URI` and a private, random `JWT_SECRET` (at least 32 characters). Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Do not commit credentials.
3. Run `npm run dev`, then open http://localhost:5173. The Vite development proxy targets http://localhost:5000; set `VITE_API_URL` in `client/.env` if the API runs elsewhere.
4. Register a Developer through the app. To provision an Administrator, set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in the server environment (or temporarily in its ignored .env file), then run `npm run admin -w server`. Remove the provisioning password from the environment afterward. Public registration never grants Admin privileges.
5. Optional: run `npm run seed -w server` against a demo database after provisioning an Admin and registering a Developer. This inserts sample records through the same incident service as the API. Sample incidents are assigned to the first active Developer when available.

For a local replica set, create a dedicated data directory, run `mongod --dbpath <data-directory> --replSet rs0 --bind_ip localhost` in one terminal, then run `mongosh --eval "rs.initiate()"` in another. Use the example URI after the primary is elected. If a separate MongoDB service is already listening on 27017, choose a free port and update both the replica set configuration and URI.

## Try a disposable demo

After installing dependencies, run `node scripts/demo.js` from the server directory and `npm run dev -w client` from the project root in a separate terminal. Open http://localhost:5173 and sign in with the temporary credentials printed by the demo. The API listens only on loopback and uses a disposable MongoDB replica set with sample data. Set `MONGOMS_SYSTEM_BINARY` as described below to avoid downloading MongoDB on first run. Stop both processes with Ctrl+C when finished.

## Verify

- `npm run build` creates the static production client. **Verified locally:** Vite 8.4.2, 2887 modules transformed, 837 ms build duration, JS bundle 820.64 kB (gzip: 245.32 kB), build status successful. The JS bundle exceeds the recommended 500 kB chunk size.
- `npm test` starts an isolated test replica set; it never uses the application database. **Verified locally:** 2 test suites passed, 21 test cases passed, 0 failed, 9.996 seconds execution time, isolated MongoDB replica set used for testing.
- Import the [Postman collection](docs/postman_collection.json) and follow [Testing](docs/TESTING.md).
- [Security Review](docs/SECURITY_REVIEW.md): 0 production dependency vulnerabilities, 18 moderate development dependency vulnerabilities, 0 high/critical vulnerabilities.
- [Final Project Audit](docs/FINAL_PROJECT_AUDIT.md): Complete project verification summary.

## Deployment

- **MongoDB Atlas:** create a database user scoped to the IncidentOps database and configure network access for the API service.
- **Render:** run `npm ci` at the repository root; start with `npm start -w server`; set the MongoDB URI, JWT secret, and exact Vercel origin in `CLIENT_ORIGINS`. Use `/api/health` for health checks. Set the proxy hop count only if it matches the actual proxy topology.
- **Vercel:** use the Vite preset with `client` as the project root and enable access to workspace files outside that directory. Set `VITE_API_URL` to the deployed API base, including `/api`. The SPA rewrite is included.

See [PRD](docs/PRD.md), [Architecture](docs/ARCHITECTURE.md), [API](docs/API_DOCUMENTATION.md), [Testing](docs/TESTING.md), [Security Review](docs/SECURITY_REVIEW.md), [Final Audit](docs/FINAL_PROJECT_AUDIT.md), and the [Code0 evidence log](docs/CODE0_USAGE.md). Licensed under [MIT](LICENSE).
