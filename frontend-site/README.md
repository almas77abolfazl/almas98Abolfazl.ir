# Public site

Angular serves English routes at the root and Persian routes under `/fa`. Start the API first and set `PRERENDER_API_BASE_URL` as shown in [local setup](../docs/development.md#start-the-public-site).

When adding a page, check the [browser router](src/app/app.routes.ts), [build-time routes](src/app/app.routes.server.ts), SEO metadata and both language variants. Test direct entry and in-app navigation.

Run `npm run build` with a reachable API. Check the resulting HTML in `dist/frontend-site/browser` before relying on client-side rendering. See [architecture](../docs/architecture.md) for the fallback behavior.
