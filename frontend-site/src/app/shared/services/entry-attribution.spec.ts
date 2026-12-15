import { entryAttribution } from './entry-attribution';
describe('entry attribution', () => {
  it('prefers explicit tags and discards private parameters', () => {
    expect(
      entryAttribution(
        '?utm_source=Instagram&utm_medium=bio&utm_campaign=article&token=secret',
        'https://google.com/private',
        'example.org',
      ),
    ).toEqual({ source: 'instagram', medium: 'bio', campaign: 'article' });
  });
  it('only keeps the external hostname and never counts reloads or internal links', () => {
    expect(entryAttribution('', 'https://chatgpt.com/private?q=x', 'example.org').source).toBe('chatgpt.com');
    expect(entryAttribution('', '', 'example.org').source).toBe('direct');
    expect(entryAttribution('', 'https://www.example.org/', 'example.org')).toEqual({});
    for (const type of ['reload', 'back_forward'])
      expect(entryAttribution('?utm_source=ig', '', 'example.org', type)).toEqual({});
  });
});
