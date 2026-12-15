# Deployment and recovery

The [production stack](../docker-compose.yml) uses Linux, Docker Compose v2 and BuildKit. The host reverse proxy terminates HTTPS and forwards the public domain to `127.0.0.1:3001`. The site container routes `/admin/` to the editor and API requests to NestJS. PostgreSQL stays on the Compose network. The API binds to host loopback on port 3000 for prerendering. Compose publishes ports 3001 and 3002 on all interfaces. Restrict direct access at the host or provider boundary.

## First deployment

1. Put a clean checkout on the host. The workflows expect `/portfolio/almas98Abolfazl.ir`. The deployment user needs Docker access and permission to pull from the repository.
2. Create a private root `.env` from [.env.example](../.env.example). Set the public HTTPS origin, a unique admin username and password, a strong URL-safe database password and a separate random JWT secret of at least 32 characters. Generate independent values with `openssl rand -hex 48`. Keep the file readable only by the operator. The backup scripts source it as shell code.
3. Check the target database and back up any existing installation. The backend entrypoint attempts `prisma db push` at startup. Schema sync can fail while the Node process still starts. Review logs and query the API before building the public image. Admin credentials come from the environment. Do not run the seed on this database.

Run from the checkout on the host. Stop if a step fails.

```sh
docker compose config --quiet
docker compose build backend frontend-admin
docker compose up -d --wait backend
docker compose logs --tail=60 backend
curl -fsS http://127.0.0.1:3000/api/articles
docker compose build --no-cache frontend-site
docker compose up -d --no-deps frontend-admin frontend-site
docker compose ps
```

The public image uses host networking during the build to fetch current content from the local API. Build before replacing the running site. Check the HTTPS homepage, a Persian article, a media URL, `/admin/`, `/feed.xml` and `/sitemap.xml`. Inspect the initial HTML for the article title and canonical URL.

## GitHub Actions

Configure repository secrets `SSH_HOST`, `SSH_USER`, `SSH_KEY` and optionally `SSH_PORT` (defaults to 22). Fork maintainers should review the remote paths, repository name and domain before enabling deployments.

| Workflow | Trigger and effect |
| --- | --- |
| [CI](../.github/workflows/ci.yml) | Pushes and pull requests targeting main or develop run app checks. The public build needs a live API, so CI type-checks and tests that app. |
| [Deploy](../.github/workflows/deploy.yml) | Eligible pushes to main run verification, pull main on the host, update the API and rebuild the frontends. A manual run on main also deploys. |
| [Rebuild](../.github/workflows/rebuild-site.yml) | Manual dispatch ensures the backend is up and refreshes the static site from the existing server checkout and database. It does not pull code. |

For a documentation-only push, see the deployment workflow's ignored paths. For mixed maintenance changes that should only run checks, include `[no deploy]` in the **last commit message** of the push. This marker does not apply to manual dispatches. A later deployment pulls all changes on main.

To enable the editor's rebuild button, set `GITHUB_REBUILD_TOKEN` on the backend with Actions write access scoped to this repository. Check `GITHUB_REPO` and `GITHUB_REBUILD_REF`. Leave the token blank locally. After editing or unpublishing content, rebuild and verify the affected URLs. Old HTML can remain visible until the build completes.

## Backup and recovery

Run `bash scripts/backup.sh` from the root with PostgreSQL running. The [backup script](../scripts/backup.sh) archives a SQL dump and the root uploads directory in `/var/backups/almas98abolfazl`. Pass another directory as the first argument if needed. Rotation keeps seven archives by default. Restrict access, retain an encrypted off-host copy and store secrets separately. Pause writes for a consistent database and media snapshot.

**Restoring overwrites data.** First test a trusted archive on an isolated stack with a separate database and uploads directory. The [restore script](../scripts/restore.sh) accepts an absolute archive path, starts PostgreSQL, runs SQL containing drop statements and overlays uploaded files. Files absent from the archive may remain on disk. Check SQL output for errors even if the script finishes.

Before live recovery, stop writes and take a fresh backup. Restore only after confirming the target. Verify record counts, uploads and credentials, restart compatible services, then regenerate public HTML. For a code rollback, prefer reverting the affected commits after checking schema compatibility. A Git revert cannot restore deleted database records.
