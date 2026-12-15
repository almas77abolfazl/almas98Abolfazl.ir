# Abolfazl Nasiri Almas · Portfolio & CMS

[![CI](https://github.com/almas77abolfazl/almas98Abolfazl.ir/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/almas77abolfazl/almas98Abolfazl.ir/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-MIT-43766c)](LICENSE)

A bilingual portfolio and engineering blog with a custom editor and first-party analytics. I use it to publish in English and Persian, manage projects and see how readers find my writing.

**[Visit the site](https://almas98abolfazl.ir/) · [نسخه فارسی](https://almas98abolfazl.ir/fa) · [Read the blog](https://almas98abolfazl.ir/blog) · [Run locally](docs/development.md)**

[![English portfolio homepage](docs/images/homepage.webp)](https://almas98abolfazl.ir/)

## From a draft to a reader

- **Write** in Markdown, preview code and tables, and publish each article in its own language. Persian pages support right-to-left layouts alongside English code and technical terms.
- **Deliver** prerendered HTML with page-specific metadata. The build fetches published content from the API. A browser fallback handles new routes between builds.
- **Understand traffic** with separate counts for page views and unique browsers. Follow a reader's path through the site and compare article landings from search, social networks, AI assistants and tagged links.

| [Persian homepage](docs/images/homepage-fa.webp) | [Article reader](docs/images/article.webp) |
| --- | --- |
| ![Right-to-left portfolio](docs/images/homepage-fa.webp) | ![Markdown article with formatted content](docs/images/article.webp) |
| **[Admin dashboard](docs/images/admin-dashboard.webp)** | **[Traffic sources](docs/images/traffic-sources.webp)** |
| ![Admin overview](docs/images/admin-dashboard.webp) | ![Entry source report](docs/images/traffic-sources.webp) |

[View the full analytics screen](docs/images/analytics.webp). Admin screenshots use sample data.

## Inside the repository

| Directory | Stack | Responsibility |
| --- | --- | --- |
| [frontend-site](frontend-site/) | Angular 22, Tailwind CSS | Public routes, Markdown rendering, prerendering and SEO |
| [frontend-admin](frontend-admin/) | Angular 22, Tailwind CSS | Content editing, moderation, reports and rebuild requests |
| [backend](backend/) | NestJS 11, Prisma 7, PostgreSQL 17 | REST API, authentication, uploads and analytics |
| [scripts](scripts/) | Bash, Docker Compose | Database and media backup and recovery |

## Run locally

Start with Node.js 22.22+, npm and Docker Compose v2.

```sh
git clone https://github.com/almas77abolfazl/almas98Abolfazl.ir.git
cd almas98Abolfazl.ir
docker compose -f docker-compose.dev.yml up -d --wait postgres
```

Follow the [development guide](docs/development.md#start-the-database-and-api) to configure the API and start both apps. The guide uses port 3000 for the API, 4200 for the site and 4201 for the editor. The database starts empty. Add your own content through the editor. **The optional seed clears existing data.**

## Documentation

- [Architecture](docs/architecture.md) covers routing, publication and static builds.
- [Database](docs/database.md) maps models, relationships and schema changes.
- [Analytics](docs/analytics.md) explains counting, attribution and privacy limits.
- [Deployment](docs/DEPLOYMENT.md) covers GitHub Actions, rebuilds and recovery.

See the [changelog](CHANGELOG.md) for milestones and [issues](https://github.com/almas77abolfazl/almas98Abolfazl.ir/issues) for open work. Read the [contribution guide](CONTRIBUTING.md) before opening a pull request. Report vulnerabilities [privately](SECURITY.md).

## License

The source code is available under the [MIT License](LICENSE). If you run your own portfolio, replace the personal content, images, domain and social links with your own.
