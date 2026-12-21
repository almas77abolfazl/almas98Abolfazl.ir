# Database reference

PostgreSQL 17 and Prisma 7 store the application data. The [schema](../backend/prisma/schema.prisma) defines the exact columns, types, defaults and indexes. [Prisma configuration](../backend/prisma.config.ts) loads the connection string for CLI commands. Runtime queries use the injected [Prisma service](../backend/src/prisma/prisma.service.ts) with the PostgreSQL adapter.

## What each table represents

| Model | Responsibility and relationships |
| --- | --- |
| AboutMe | Profile text, links, location, avatar and résumé URLs |
| Experiences | Roles, companies, dates, technologies and display order |
| Educations | Academic history, fields of study and display order |
| SkillCategory | Labels and ordering for skill groups |
| Skills | Proficiency, order, legacy category text and optional category reference. Removing a category clears the reference. |
| Articles | Unique slug, language, Markdown, excerpt, cover, tags, reading time, publication state and cached likes |
| ArticleLike | One row per article and IP hash. The unique pair prevents duplicate likes and deleting an article removes its likes. |
| Projects | Bilingual descriptions, technology stack, demo and repository links, visibility and order |
| Videos | Platform, video ID, titles, thumbnails and display order |
| Media | File metadata, URL and alternative text. The actual files live under uploads. |
| SiteSettings | Site name, canonical origin, theme and section visibility |
| ContactMessage | Submitted messages and read state. Keep exports private. |
| Testimonial | Author details, optional LinkedIn source and author profile URLs, and moderation state. Imported recommendations use the original date in `createdAt`. The public submission form cannot set source links. Publish only approved submissions. |
| PageView | Page path, time, optional browser UUID and optional entry labels. See [analytics](analytics.md). |

## Data conventions

- The application treats profile and settings as individual records. Their primary keys alone do not enforce a single row.
- Many translated fields use an optional `Fa` suffix. Articles instead carry a language on each row. Slugs must be unique across languages.
- The publication flag controls visibility. A future date does not schedule publishing. First publication normally sets a missing date. Older published rows may lack one, so keep that case distinct from a new draft.
- Page views are linked to content by path. Renaming a slug can separate old views from the current article. The legacy PageView IP hash is unused for current visitor counts. Article likes use their own hash.
- Preserve server-managed IDs, dates, likes and analytics when moving approved content between environments. Publish only the selected content and its assets. A database restore replaces unrelated data.

## Changing the schema

From the backend directory, check the target database before running these commands on a development database.

```sh
npx prisma validate
npm run prisma:push
npx prisma generate
```

Restart NestJS after generation. Test old and new records, update DTOs and frontend types, then run [the checks](development.md#checks). The production entrypoint currently uses `prisma db push`. There is no committed migration history. Plan explicit backfills and backups for destructive changes.

**The seed script deletes existing records.** It is a historical example, not part of setup. Use only a disposable database when evaluating it. See [backup and recovery](DEPLOYMENT.md#backup-and-recovery) for production data.
