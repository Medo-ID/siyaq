/** Returns the hostname of a normal web page, or null for pages we can't run on. */
export function getSiteHostname(url: string | undefined): string | null {
  if (!url || !URL.canParse(url)) return null;
  const { protocol, hostname } = new URL(url);
  return protocol === 'http:' || protocol === 'https:' ? hostname : null;
}

export function withSiteEnabled(
  disabledSites: string[],
  hostname: string,
  enabled: boolean,
): string[] {
  const others = disabledSites.filter((site) => site !== hostname);
  return enabled ? others : [...others, hostname];
}
