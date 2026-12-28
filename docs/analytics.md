# Portfolio analytics

The dashboard opens on today in Tehran. Reports open on the last 30 calendar days including today. The comparison uses the preceding full period of the same length, so the current day can be incomplete. The API also supports inclusive from and to dates for up to 365 days.

- Each successful Angular navigation can produce a page view, including revisits. Query parameters and fragments are stripped. Admin markers, known bot/crawler user agents, and the tracking opt-out exclude local or automated activity. Requests can still be lost to network errors, blockers or the existing rate limit.
- Client IPs (resolving `CF-Connecting-IP` / `X-Forwarded-For` behind Cloudflare and Nginx) are one-way hashed with SHA-256 and a server salt into `PageView.ipHash` without storing raw IP addresses. When distinct browser IDs share the same `ipHash` in a report period, the journeys list surfaces a shared-network indicator (`sharedSessions`, `ipTag`) alongside a summary preview of the latest page and source.
- A random UUID stored under analytics.visitor.v1 in local storage identifies a browser profile on this origin. Separate devices or cleared storage may count separately. Shared profiles count together. If the admin or opt-out storage check fails, tracking is skipped. If the check succeeds but saving the ID fails, an ID may survive only for the page lifetime.
- Day and period counts each deduplicate independently. An unidentified row contributes to views only. A null unique count means the period has views but no known identifiers. Preserve nulls on pre-upgrade rows.
- Journey numbers are transient, ordered by latest activity. The authenticated report includes the latest 100 browsers and at most 100 steps per browser in the selected window. Steps use server timestamps. Expand a browser row to see numbered views in chronological order. Entry labels appear on the corresponding page view. When only the last 100 views are shown, numbering retains each view’s position in the selected period. The list combines tabs and visits across the whole period.
- Article and project totals match current published records by path after stripping the language prefix. Deleted or renamed routes remain in overall traffic. Article likes are surviving likes created within the period.
- The report currently processes the selected and previous period in memory. Move aggregation to PostgreSQL and paginate journeys if traffic grows.

## Rollout

Apply the nullable PageView.visitorId UUID column first. The backend container runs Prisma db push at startup. Verify the column and deploy the backend before the panel and public frontend. Existing records need no update. Retain the nullable column on application rollback.

The identifier persists until browser storage is cleared, and stored views have no automatic expiry. The footer provides a browser opt-out that also clears the identifier. Do Not Track and Global Privacy Control suppress tracking. The report lists up to 100 recent unidentified views separately.

## Entry sources

The first navigation in a fresh document records the utm_source label or the external hostname. Refreshes, history restores and same-host referrals do not create entries. No source on a new entry is labeled direct or unknown. Null sources on older rows and internal navigation are excluded. Entries are not timed sessions. A returning browser can have several entries, even from different providers.

Only use public labels in utm_source, utm_medium and utm_campaign. Labels are self-reported, not proof of origin. The referrer path and query are never sent. AI article rankings count direct article landings and use article language. Campaign counts require a medium or campaign tag.
