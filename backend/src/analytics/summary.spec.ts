import { DAY, TEHRAN, summarize } from './summary';

const start = Date.parse('2026-12-14T20:30:00Z');
const content = new Map([
  ['/blog/a', { title: 'Article' }],
  ['/projects/x', { title: 'X' }],
]);
const row = (url: string, visitorId: string | null, offset = 0) => ({
  url,
  visitorId,
  createdAt: new Date(start + offset),
});
it('counts five navigations as one visitor and keeps repeat steps', () => {
  const urls = ['/', '/fa/blog/a', '/fa/projects/x', '/blog/a?src=a', '/'];
  const r = summarize(
    urls.map((url, i) => row(url, 'a', i)),
    start,
    1,
    content,
  );
  expect(r.totals).toMatchObject({ visitors: 1, pageViews: 5, articleViews: 2, projectViews: 1 });
  expect(r.journeys[0].map((x) => x.url)).toEqual(['/', '/fa/blog/a', '/fa/projects/x', '/blog/a', '/']);
});
it('deduplicates across Tehran days without inventing legacy visitors', () => {
  expect(TEHRAN).toBe(12600000);
  const r = summarize(
    [row('/', null), row('/', 'a', DAY), row('/', 'a', 2 * DAY), row('/', 'b', 2 * DAY)],
    start,
    3,
    content,
  );
  expect(r.daily.map((d) => d.visitors)).toEqual([null, 1, 2]);
  expect(r.daily[0].date).toBe('2026-12-15');
  expect(r.totals).toMatchObject({ visitors: 2, unknown: 1 });
});

it('lists unlinked views separately, newest first, without query strings', () => {
  const r = summarize(
    [row('/', null), row('/blog/a', 'a', 1), row('/fa/blog/a?x=1', null, 2)],
    start,
    1,
    content,
  );
  expect(r.recent.map((v) => v.url)).toEqual(['/fa/blog/a', '/']);
  expect(r.recent[0].title).toBe('Article');
  expect(r.journeys).toHaveLength(1);
});

it('flags separate browser IDs sharing the same ipHash in journeyIpMeta', () => {
  const r = summarize(
    [
      { ...row('/', 'a', 1), ipHash: 'abcd1234ef567890' },
      { ...row('/blog/a', 'b', 2), ipHash: 'abcd1234ef567890' },
      { ...row('/', 'c', 3), ipHash: '9999000011112222' },
    ],
    start,
    1,
    content,
  );
  expect(r.journeyIpMeta).toEqual([
    {},
    { sharedSessions: 2, ipTag: 'abcd' },
    { sharedSessions: 2, ipTag: 'abcd' },
  ]);
});
