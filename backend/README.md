# Portfolio API

NestJS serves the public site and the authenticated editor under `/api`. Start with [local setup](../docs/development.md) and the [schema reference](../docs/database.md).

- [Admin](src/admin/) manages content. Protect writes with the server auth guard and validate the incoming DTO.
- [Analytics](src/analytics/) accepts page views at `POST /api/analytics/track`. Both `GET /api/analytics/stats` and `GET /api/analytics/reports` require authentication.
- [RSS](src/rss/) and [sitemap](src/sitemap/) expose published content for discovery.

Run `npm test -- --runInBand` for unit tests and `npm run test:e2e -- --runInBand` for HTTP smoke tests. The smoke tests substitute Prisma. Verify schema changes separately with disposable PostgreSQL.
