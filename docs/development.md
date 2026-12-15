# Local development

Use Node.js 22.22 or a later 22.x release, npm, Git, Docker with Compose v2 and Chrome for browser tests. Each app has its own lockfile. Run commands from the repository root unless a block changes directory.

## Start the database and API

```sh
docker compose -f docker-compose.dev.yml up -d --wait postgres
cd backend
npm ci
```

Create `.env` in the backend directory from [.env.example](../backend/.env.example) if it is missing. In PowerShell, run `if (!(Test-Path .env)) { Copy-Item .env.example .env }`. On macOS or Linux, run `cp -n .env.example .env`.

Check that `DATABASE_URL` points to the local database on port 5433. Run the following in the same terminal.

```sh
npm run prisma:push
npm run start:dev
```

The API should return a JSON array at [localhost:3000/api/articles](http://localhost:3000/api/articles). An empty list is expected on first launch. The API gets admin credentials from the environment. No seed is required. **The existing seed script clears several tables.**

## Start the public site

In a second terminal, install dependencies and give the server renderer an absolute API URL.

```sh
cd frontend-site
npm ci
PRERENDER_API_BASE_URL=http://127.0.0.1:3000/api npm start
```

In PowerShell use these last two lines after installing dependencies.

```powershell
$env:PRERENDER_API_BASE_URL = 'http://127.0.0.1:3000/api'
npm start
```

Open [English](http://localhost:4200/) or [Persian](http://localhost:4200/fa). The development proxy forwards browser requests under `/api` to port 3000.

## Start the editor

In a third terminal run the following.

```sh
cd frontend-admin
npm ci
npm start -- --port 4201
```

Open [localhost:4201](http://localhost:4201/) and sign in with the values from your local backend environment. Set the profile and site URL first. Create a draft, preview the Markdown, publish it, then check the corresponding blog language. Use a separate browser profile to test analytics because the admin marker excludes your own visits.

The root [VS Code configuration](../.vscode/launch.json) includes **Full Stack: Debug All** for Windows PowerShell. Install dependencies in each app first. The setup task preserves existing environment files and syncs the configured database. Verify the target before launching.

## Checks

| Directory | Commands |
| --- | --- |
| backend | `npx tsc --noEmit`, `npm run build`, `npm test -- --runInBand`, `npm run test:e2e -- --runInBand` |
| frontend-admin | `npx tsc --noEmit`, `npm test -- --watch=false --browsers=ChromeHeadless`, `npm run build` |
| frontend-site | `npx tsc --noEmit`, `npm test -- --watch=false --browsers=ChromeHeadless`, `npm run build` with the API running and the environment variable above |

The API smoke tests use the real NestJS routing stack and a test double for Prisma. For database changes, also verify against a disposable PostgreSQL instance. For a public build, inspect `frontend-site/dist/frontend-site/browser` for route HTML, both languages and the CSR fallback.

## Stop and troubleshoot

Stop dev servers with Ctrl+C. From the root run `docker compose -f docker-compose.dev.yml down` to stop the local database while retaining its volume.

- A blank site can mean the database is empty. Check the articles endpoint and the admin settings.
- If prerender fails, verify the API address ends in `/api` and is reachable from the build process.
- If Prisma types lag behind the schema, regenerate the client and restart the API.
- Development and production Compose use a volume called `postgres_data`. Use separate Compose project names or separate hosts to keep them isolated. Never use a production database for local tests.
