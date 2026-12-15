# Working in this repository

Read [architecture](docs/architecture.md) for request flow and [development](docs/development.md) for commands. Check [database](docs/database.md) and [analytics](docs/analytics.md) before changing stored data or report semantics. Use GitHub Issues for active work.

- Both frontends use Angular 22 standalone components, lazy routes, signals and zoneless rendering. Keep asynchronous UI state reactive. Prefer built-in control flow and typed interfaces.
- Keep English and Persian copy together. Test direct navigation, browser history and mixed-direction titles in RTL and LTR. Keep the Tailwind v4 class-based dark variant and check both themes.
- Keep Markdown preview aligned with the reader. Check tables, syntax highlighting and long articles. Avoid browser globals in prerender code. Reserve space for media and defer offscreen requests when appropriate.
- Use NestJS DTO validation, the existing auth guard and the shared Prisma service. Load environment variables before initializing the app. Convert database bigint counts before JSON serialization.
- Check the target database before any schema sync. Keep real credentials, uploads, private messages, visitor data and database dumps out of commits, screenshots and tests. The seed clears data.
- Run the [relevant checks](docs/development.md#checks) and document changed behavior. Keep unrelated user changes. Use focused commits with English summaries.
- Read [deployment](docs/DEPLOYMENT.md) before pushing to main. Changes there can update the live site. An explicit rebuild also affects production.
