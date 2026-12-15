// Only send the referring host or a campaign label, never the full URL.
export function entryAttribution(search: string, referrer: string, host: string, navigation?: string) {
  if (navigation === 'reload' || navigation === 'back_forward') return {};
  const params = new URLSearchParams(search);
  const label = (name: string) => {
    const value = params.get(name)?.trim();
    return value && /^[\p{L}\p{N}_. -]{1,80}$/u.test(value) ? value : undefined;
  };
  let domain = '';
  try {
    const url = new URL(referrer);
    if (['http:', 'https:'].includes(url.protocol)) domain = url.hostname.replace(/^www\./, '');
  } catch {
    /* Missing referrer */
  }
  if (domain && domain === host.replace(/^www\./, '')) return {};
  const safeHost = domain.length <= 160 && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain);
  return {
    source: label('utm_source')?.toLowerCase() || (safeHost ? domain : 'direct'),
    medium: label('utm_medium'),
    campaign: label('utm_campaign'),
  };
}
