import { classify } from './traffic';
import { summarize, TEHRAN } from './summary';
it('matches domains, including specific AI subdomains, without matching deceptive suffixes', () => {
  expect(classify('l.instagram.com').name).toBe('Instagram');
  expect(classify('gemini.google.com').group).toBe('ai');
  expect(classify('chatgpt.com.example.org').group).toBe('other');
  expect(classify('notinstagram.com').group).toBe('other');
});
it('counts entries separately from visits and assigns AI referrals to the landing article', () => {
  const start = Date.UTC(2026, 11, 15) - TEHRAN;
  const row = { createdAt: new Date(start), url: '/fa/blog/a', visitorId: 'one' };
  const r = summarize(
    [
      { ...row, source: 'chatgpt.com' },
      row,
      { ...row, source: 'ChatGPT', url: '/' },
      { ...row, source: 'instagram', medium: 'bio', campaign: 'winter' },
      { ...row, visitorId: null },
    ],
    start,
    1,
    new Map([['/blog/a', { title: 'Guide', language: 'fa' }]]),
  );
  expect(r.traffic).toMatchObject({
    total: 3,
    ai: 2,
    articles: [{ title: 'Guide', entries: 1, language: 'fa' }],
    campaigns: [{ name: 'Instagram', entries: 1 }],
  });
  expect(r.traffic.sources[0]).toMatchObject({ visitors: 1, entries: 2 });
  expect(r.journeys[0][0].source).toBe('ChatGPT');
  expect(r.journeys[0][1].source).toBeUndefined();
});
