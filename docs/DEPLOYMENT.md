# Deploying the fictional KindBridge demo

## Recommended setup

Use one **Render Web Service** running the Node.js backend and built frontend together, with a persistent disk mounted at `/var/data`. The SQLite database lives at `/var/data/kindbridge.sqlite`.

Render requires a paid web service for a persistent disk. Its disk is available to one service instance at runtime. Disk-backed services cannot scale to multiple instances or use zero-downtime deploys. Render's ordinary service filesystem is ephemeral. See the [Render web service guide](https://render.com/docs/web-services) and [persistent disk documentation](https://render.com/docs/disks).

This is a deployment plan. No service, account or paid resource has been created.

## Build and start

| Setting | Value |
| --- | --- |
| Runtime | Node.js |
| Node version | `26.10.0`, from `.node-version` |
| Build command | `npm ci --include=dev && npm run build` |
| Start command | `npm start` |
| Health check path | `/healthz` |
| Persistent disk mount | `/var/data` |
| Database environment variable | `DB_PATH=/var/data/kindbridge.sqlite` |

Render supplies `PORT`. The server listens on `0.0.0.0` and uses that port. The production entry point serves `dist/` and the API from the same process.

## Deployment steps

1. Review the repository and screenshots before sharing. Keep `.env` and local database files outside Git.
2. In Render, create a Node.js Web Service from the repository after deciding on a paid plan and accepting its cost.
3. Enter the build and start commands above. Attach a persistent disk at `/var/data`.
4. Set `DB_PATH` to `/var/data/kindbridge.sqlite`. Leave AI settings empty for the fictional local-interpreter demo.
5. Set the health check path to `/healthz` and deploy when authorized.
6. Open the service URL. Check the fictional banner, discovery, matching and coordinator receipt flow.

The server initializes and seeds an empty database on startup. Existing records are retained on subsequent starts. The disk is unavailable during Render builds, so database initialization happens at runtime.

## Optional live AI

Set `AI_API_KEY`, `AI_MODEL` and, if needed, `AI_BASE_URL` as server environment variables. The provider must support the chat-completions JSON response format used by `server/ai.mjs`. Keep the key out of repository files. Live calls can incur provider charges. Use fictional inputs and obtain approval before enabling a paid provider.

## Demo boundaries

All visitors share the same fictional SQLite records and selectable demo personas. Offers, edits and resets affect the shared demo. There are no private accounts or real organization verification. Avoid entering personal information or real donation details. Consider a separate disposable demo instance for presentations.

Maintain database-aware backups if retaining demo changes matters. A future multi-instance deployment needs a shared database and a redesign of the current SQLite persistence layer. This prototype has only been tested locally in production mode. Render deployment and billing have not been tested.

## Local production check

```sh
npm ci --include=dev
npm test
npm run build
npm run seed
npm start
```

Open [http://localhost:5173](http://localhost:5173) and [the health endpoint](http://localhost:5173/healthz). To avoid using an existing local database, set `DB_PATH` to a new file path before running seed and start.
