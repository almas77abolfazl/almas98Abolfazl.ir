import { classify, traffic } from './traffic';
export const DAY = 86400000;
export const TEHRAN = 3.5 * 3600000; // UTC+03:30 throughout the site's history (since 2026).
type View = {
  source?: string | null;
  medium?: string | null;
  campaign?: string | null;
  url: string;
  createdAt: Date;
  visitorId: string | null;
  ipHash?: string | null;
};
type Content = { title: string; language?: string; titleFa?: string | null };
export function canonical(url: string) {
  return (
    url
      .split(/[?#]/)[0]
      .replace(/^\/fa(?=\/|$)/, '')
      .replace(/\/+$/, '') || '/'
  );
}
export function summarize(rows: View[], start: number, days: number, content: Map<string, Content>) {
  const people = new Map<string, { time: Date; url: string; source?: string }[]>();
  const visitorIpHash = new Map<string, string>();
  const ipVisitors = new Map<string, Set<string>>();
  const daily = Array.from({ length: days }, (_, i) => ({
    date: new Date(start + TEHRAN + i * DAY).toISOString().slice(0, 10),
    count: 0,
    ids: new Set<string>(),
  }));
  const pages = new Map<string, number>();
  let unknown = 0,
    articleViews = 0,
    projectViews = 0;
  for (const { url, visitorId, ipHash, createdAt, source } of rows) {
    const day = daily[Math.floor((createdAt.getTime() - start) / DAY)];
    const path = canonical(url);
    day.count++;
    pages.set(path, (pages.get(path) ?? 0) + 1);
    if (content.has(path) && path.startsWith('/blog/')) articleViews++;
    if (content.has(path) && path.startsWith('/projects/')) projectViews++;
    if (!visitorId) {
      unknown++;
      continue;
    }
    day.ids.add(visitorId);
    if (ipHash) {
      visitorIpHash.set(visitorId, ipHash);
      if (!ipVisitors.has(ipHash)) ipVisitors.set(ipHash, new Set());
      ipVisitors.get(ipHash)!.add(visitorId);
    }
    if (!people.has(visitorId)) people.set(visitorId, []);
    people
      .get(visitorId)!
      .push({
        ...(source ? { source: classify(source).name } : {}),
        time: createdAt,
        url: url.split(/[?#]/)[0],
      });
  }
  const recent = rows
    .filter((row) => !row.visitorId)
    .slice(-100)
    .reverse()
    .map(({ createdAt, url }) => ({
      time: createdAt,
      url: url.split(/[?#]/)[0],
      ...content.get(canonical(url)),
    }));
  const ranked = [...pages]
    .map(([url, count]) => ({ url, count, ...content.get(url) }))
    .sort((a, b) => b.count - a.count);
  const sortedEntries = [...people.entries()].sort(
    (a, b) => b[1][b[1].length - 1].time.getTime() - a[1][a[1].length - 1].time.getTime(),
  );
  return {
    traffic: traffic(rows, content, canonical),
    totals: {
      pageViews: rows.length,
      visitors: people.size || (unknown ? null : 0),
      unknown,
      articleViews,
      projectViews,
    },
    daily: daily.map(({ ids, ...day }) => ({ ...day, visitors: ids.size || (day.count ? null : 0) })),
    topPages: ranked.slice(0, 10),
    pages,
    recent,
    journeys: sortedEntries.map(([, steps]) => steps),
    journeyIpMeta: sortedEntries.map(([visitorId]) => {
      const ipHash = visitorIpHash.get(visitorId);
      const count = ipHash ? ipVisitors.get(ipHash)?.size ?? 0 : 0;
      return count > 1 && ipHash ? { sharedSessions: count, ipTag: ipHash.slice(0, 4) } : {};
    }),
  };
}
