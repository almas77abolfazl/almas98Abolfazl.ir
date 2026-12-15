const providers: Record<string, Record<string, string[]>> = {
  ai: {
    ChatGPT: ['chatgpt.com', 'chat.openai.com', 'openai.com', 'openai'],
    Gemini: ['gemini.google.com'],
    Claude: ['claude.ai'],
    Perplexity: ['perplexity.ai'],
    Copilot: ['copilot.microsoft.com'],
    Grok: ['grok.com'],
    DeepSeek: ['deepseek.com'],
  },
  search: {
    Google: [
      'google.com',
      'google.co.uk',
      'google.de',
      'google.fr',
      'google.ca',
      'google.co.in',
      'google.ae',
      'google.com.tr',
    ],
    Bing: ['bing.com'],
    DuckDuckGo: ['duckduckgo.com'],
    Yahoo: ['search.yahoo.com'],
  },
  social: {
    Instagram: ['instagram.com', 'ig'],
    LinkedIn: ['linkedin.com', 'lnkd.in'],
    X: ['x.com', 'twitter.com', 'twitter', 't.co'],
    Telegram: ['t.me', 'telegram.org', 'telegram.me'],
    Facebook: ['facebook.com', 'fb.com'],
    YouTube: ['youtube.com', 'youtu.be'],
  },
  developer: {
    GitHub: ['github.com'],
    'Stack Overflow': ['stackoverflow.com', 'stackoverflow'],
    DEV: ['dev.to'],
  },
};
export function classify(value: string) {
  const host = value
    .trim()
    .toLowerCase()
    .replace(/^www\./, '');
  if (host === 'direct') return { name: 'direct', group: 'direct' };
  for (const [group, entries] of Object.entries(providers)) {
    for (const [name, aliases] of Object.entries(entries)) {
      if (
        host === name.toLowerCase() ||
        aliases.some((a) => host === a || (a.includes('.') && host.endsWith('.' + a)))
      )
        return { name, group };
    }
  }
  return { name: host, group: 'other' };
}

type Entry = {
  source?: string | null;
  medium?: string | null;
  campaign?: string | null;
  visitorId: string | null;
  url: string;
};
export function traffic(
  rows: Entry[],
  content: Map<string, { title: string; language?: string }>,
  pathOf: (url: string) => string,
) {
  const sources = new Map<string, { name: string; group: string; entries: number; ids: Set<string> }>();
  const campaigns = new Map<string, { name: string; medium: string; campaign: string; entries: number }>();
  const articles = new Map<string, { name: string; title: string; language: string; entries: number }>();
  let total = 0,
    ai = 0;
  for (const row of rows) {
    if (!row.source) continue;
    total++;
    const { name, group } = classify(row.source);
    const item = sources.get(name) ?? { name, group, entries: 0, ids: new Set<string>() };
    item.entries++;
    if (row.visitorId) item.ids.add(row.visitorId);
    sources.set(name, item);
    if (row.medium || row.campaign) {
      const key = JSON.stringify([name, row.medium, row.campaign]);
      const campaign = campaigns.get(key) ?? {
        name,
        medium: row.medium || '',
        campaign: row.campaign || '',
        entries: 0,
      };
      campaign.entries++;
      campaigns.set(key, campaign);
    }
    if (group === 'ai') {
      ai++;
      const path = pathOf(row.url);
      const article = content.get(path);
      if (article?.language && path.startsWith('/blog/')) {
        const key = name + '|' + path;
        const landing = articles.get(key) ?? {
          name,
          title: article.title,
          language: article.language,
          entries: 0,
        };
        landing.entries++;
        articles.set(key, landing);
      }
    }
  }
  const rank = (a: { entries: number }, b: { entries: number }) => b.entries - a.entries;
  return {
    total,
    ai,
    sources: [...sources.values()]
      .map(({ ids, ...item }) => ({ ...item, visitors: ids.size || null }))
      .sort(rank),
    campaigns: [...campaigns.values()].sort(rank),
    articles: [...articles.values()].sort(rank),
  };
}
