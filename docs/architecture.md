# How the portfolio works

The site and admin are separate Angular 22 applications. A NestJS 11 API serves both. PostgreSQL holds the content and analytics, while uploaded files live on disk. A request to an article can succeed before the visitor runs JavaScript because the public build generates an HTML file for each published slug.

```mermaid
flowchart LR
  Reader --> Web[Public Nginx]
  Editor --> Web
  Web -->|/admin/| Panel[Admin Nginx]
  Web -->|/api/| API[NestJS]
  Web --> HTML[Prerendered pages]
  API --> DB[(PostgreSQL 17)]
  API --> Uploads[Mounted uploads]
  Builder[Angular prerender] -->|Build time| API
  Builder --> HTML
```

## From draft to live article

1. The admin editor previews Markdown, then sends a validated payload to the [admin API](../backend/src/admin/admin.controller.ts). The [service](../backend/src/admin/admin.service.ts) calculates reading time and handles the first publication date.
2. The public API lists published articles by language. The public router uses the slug for detail pages. Projects use their IDs. A draft can stay in the database without appearing in the public API.
3. [Server routes](../frontend-site/src/app/app.routes.server.ts) ask the API for the current slugs and IDs during a build. [Server configuration](../frontend-site/src/app/app.config.server.ts) requires an absolute API URL. Browser traffic uses relative `/api` requests.
4. [Nginx](../frontend-site/nginx.conf) serves existing route HTML and uses `index.csr.html` for newly created routes. Editing, unpublishing or deleting an item can leave an older HTML snapshot in place. Rebuild and check both languages after a change. An accepted rebuild request only confirms dispatch. Check GitHub Actions for the result.

## Language, layout and search

English URLs live at the root. Persian URLs use `/fa`. The [language service](../frontend-site/src/app/shared/services/i18n.service.ts) updates language and direction on navigation, including browser history. The URL controls interface language. Each article has its own language and content. Opening the Persian shell does not translate an English article.

Project cards show the first paragraph of the description with inline **bold** emphasis. The full project page renders Markdown. In the experience tab, the first non-empty line introduces a role and each subsequent non-empty line becomes a highlight.

The [article reader](../frontend-site/src/app/features/article-detail/article-detail.component.ts) builds its table of contents from the rendered H2 and H3 headings. The list follows the article's text direction. Selecting a section updates the current URL fragment in place, preserving the query string and avoiding a new page view. The mobile list collapses before scrolling so the selected heading stays below the header.

| Public route | Purpose |
| --- | --- |
| `/` | Profile, experience, skills and featured sections |
| `/about-me` | Profile tabs including experience, skills and contact |
| `/blog`, `/blog/:slug` | Article list and Markdown reader |
| `/projects`, `/projects/:id` | Published projects and detail pages |
| `/videos` | Embedded videos |

Both URL families redirect the old skills and experiences routes to About Me. The [SEO service](../frontend-site/src/app/shared/services/seo.service.ts) maintains title, canonical URL, language alternates, social cards, robots and structured data. The API generates [RSS](../backend/src/rss) and the [sitemap](../backend/src/sitemap). Keep the route list, sitemap and [llms.txt](../frontend-site/public/llms.txt) aligned.

## Editing and reporting

The admin is a browser application with [lazy routes](../frontend-admin/src/app/app.routes.ts), an authentication guard and a bearer-token interceptor. The server verifies credentials from its environment and checks tokens on protected requests. The admin cookie helps exclude self-visits from analytics. It does not grant access.

The public app records browser navigation after redirects. [Analytics](analytics.md) explains how page views, unique browsers, journeys and traffic sources differ. The admin dashboard and reports share the same [report component](../frontend-admin/src/app/features/reports). They start on today and 30 days respectively.

## Where to make a change

| Change | Start here | Also check |
| --- | --- | --- |
| Add a profile field | [Schema](../backend/prisma/schema.prisma) and [admin DTOs](../backend/src/admin) | Public API types, admin forms and Persian fallback |
| Change article formatting | [Public renderer](../frontend-site/src/app/shared/services/markdown.service.ts) | [Editor](../frontend-admin/src/app/core/components/markdown-editor/markdown-editor.component.ts), tables, code and mixed-direction text |
| Add a report | [Analytics controller](../backend/src/analytics/analytics.controller.ts) | Period boundaries, legacy rows, both admin languages and response privacy |
| Change routing or builds | [Client routes](../frontend-site/src/app/app.routes.ts) | Server routes, proxy configuration and [deployment](DEPLOYMENT.md) |
